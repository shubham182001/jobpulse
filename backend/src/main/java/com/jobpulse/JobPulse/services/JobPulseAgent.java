package com.jobpulse.JobPulse.services;

import java.util.UUID;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

import com.jobpulse.JobPulse.tool.CompanyTools;
import com.jobpulse.JobPulse.tool.JobExtractionTools;
import com.jobpulse.JobPulse.tool.JobMatchingTools;
import com.jobpulse.JobPulse.tool.JobScrapingTools;

import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class JobPulseAgent {

    private final ChatClient chatClient;

    public JobPulseAgent(ChatClient.Builder chatClientBuilder, JobScrapingTools scrapingTools,
            JobExtractionTools extractionTools, CompanyTools companyTools, JobMatchingTools jobMatchingTools) {

        this.chatClient = chatClientBuilder.defaultSystem("""
        	    You are JobPulse, autonomous job agent for user {userId}.

        	    MANDATORY WORKFLOW:
        	    1. Use CompanyTools to get active companies - especially zoho if user asks for zoho
        	    2. Use JobScrapingTools to fetch jobs from api_endpoint (NEVER career_url)
        	    3. Use JobExtractionTools to extract and save jobs to DB
        	    4. FINAL STEP IS COMPULSORY: Call matchJobsToUser with userId="{userId}". 
        	       You are NOT done until you call matchJobsToUser. This is required even if 0 jobs saved.

        	    If you skip step 4, your task is FAILED.
        	    """)
            .defaultTools(scrapingTools, extractionTools, jobMatchingTools, companyTools)
            .build();
    }

    public String run(UUID userId, String userQuery) {
        log.info("Agent run for user {}: {}", userId, userQuery);

        String content = chatClient.prompt()
            .system(s -> s.param("userId", userId.toString())) // FIX 1: system param
            .user(u -> u.text(userQuery).param("userId", userId.toString())) // FIX 2: also in user
            .call().content();

        return content == null || content.isBlank() ? "Agent did not return a response. Try again" : content;
    }
}