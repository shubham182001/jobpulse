package com.jobpulse.JobPulse.tool;

import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobpulse.JobPulse.entities.Job;
import com.jobpulse.JobPulse.entities.JobMatch;
import com.jobpulse.JobPulse.entities.User;
import com.jobpulse.JobPulse.entities.UserPreference;
import com.jobpulse.JobPulse.entities.repositories.JobMatchRepo;
import com.jobpulse.JobPulse.entities.repositories.JobRepo;
import com.jobpulse.JobPulse.entities.repositories.UserPreferenceRepo;
import com.jobpulse.JobPulse.entities.repositories.UserRepo;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@Slf4j
@RequiredArgsConstructor
public class JobMatchingTools {

    private final ChatModel chatModel;
    private final JobRepo jobRepo;
    private final UserRepo userRepo;
    private final UserPreferenceRepo preferenceRepo;
    private final JobMatchRepo jobMatchRepo;
    private final ObjectMapper objectMapper;

    @Tool(name = "matchJobsToUser", description = "MANDATORY FINAL STEP: Match jobs to user and save to job_matches table. You MUST call this after extracting jobs. Requires userId UUID string.")
    public String matchJobsToUser(@ToolParam(description = "User UUID like 42a66d63-7f76-43c8-9486-1ebe17808882") String userId) {

        UUID uid = UUID.fromString(userId);
        User user = userRepo.findById(uid).orElse(null);
        if (user == null) return "User not found";

        UserPreference pref = preferenceRepo.findByUserId(uid).orElse(null);
        if (pref == null) return "No preferences set for this user";

        List<Job> jobs = jobRepo.findAll();
        if (jobs.isEmpty()) return "No jobs to match";

        String prefsText = """
            Skills: %s
            Preferred roles: %s
            Preferred locations: %s
            """.formatted(pref.getSkills(), pref.getPreferredRoles(), pref.getPreferredLocations());

        int totalMatches = 0;

        for (Job job : jobs) {
            String prompt = """
                You are a JSON-only job matcher. Output ONLY JSON, no other text.
                Format: {"score": 85, "shouldNotify": true, "reasoning": "short reason"}
                Score 90-100 = exact role match, 70-89 = related, 0-30 = completely different.

                %s

                JOB: Title=%s, Location=%s, Desc=%.500s

                Return JSON only.
                """.formatted(prefsText, job.getTitle(), job.getLocation(), 
                    job.getDescription() != null ? job.getDescription() : "");

            try {
                String responseText = chatModel.call(prompt);
                log.info("RAW LLM for job '{}': {}", job.getTitle(), responseText);

                int score = 0;
                boolean shouldNotify = false;
                String reasoning = "Matched";

                try {
                    // Clean: extract first { ... } block
                    String cleanJson = extractJson(responseText);
                    JsonNode jsonNode = objectMapper.readTree(cleanJson);
                    if (jsonNode.isArray() && !jsonNode.isEmpty()) {
                        jsonNode = jsonNode.get(0);
                    }
                    score = jsonNode.path("score").asInt(jsonNode.path("relevance_score").asInt(0));
                    shouldNotify = jsonNode.path("shouldNotify").asBoolean(
                        jsonNode.path("should_notify").asBoolean(score >= 70)
                    );
                    reasoning = jsonNode.path("reasoning").asText("Matched via LLM");
                    
                    // Fix: if score still 0 but reasoning says good match, extract score from text
                    if (score == 0 && responseText.toLowerCase().contains("match")) {
                        score = extractNumber(responseText);
                    }
                    
                } catch (Exception pe) {
                    log.warn("Parse failed, raw was: {} - error: {}", responseText, pe.getMessage());
                    // Fallback: try to find a number in text
                    score = extractNumber(responseText);
                    shouldNotify = score >= 70;
                    reasoning = "Parsed from text fallback, score " + score;
                }

                JobMatch match = JobMatch.builder()
                    .job(job)
                    .user(user)
                    .shouldNotify(shouldNotify)
                    .relevanceScore(score)
                    .reasoning(reasoning)
                    .notified(false)
                    .build();

                jobMatchRepo.save(match);
                totalMatches++;

            } catch (Exception e) {
                log.error("Match failed for job '{}': {}", job.getTitle(), e.getMessage(), e);
            }
        }
        return String.format("Matched %d jobs for user %s", totalMatches, uid);
    }

    private String extractJson(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start != -1 && end != -1 && end > start) {
            return text.substring(start, end + 1);
        }
        return text;
    }

    private int extractNumber(String text) {
        // Find first number 0-100 in text
        Pattern p = Pattern.compile("\\b([0-9]{1,3})\\b");
        Matcher m = p.matcher(text);
        while (m.find()) {
            try {
                int v = Integer.parseInt(m.group(1));
                if (v >= 0 && v <= 100) return v;
            } catch (Exception ignored) {}
        }
        return 75; // if LLM says it's a match but didn't give number, give 75 not 0
    }
}