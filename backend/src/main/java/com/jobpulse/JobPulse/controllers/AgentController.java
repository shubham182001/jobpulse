package com.jobpulse.JobPulse.controllers;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jobpulse.JobPulse.entities.Job;
import com.jobpulse.JobPulse.entities.JobMatch;
import com.jobpulse.JobPulse.entities.repositories.JobMatchRepo;
import com.jobpulse.JobPulse.entities.repositories.JobRepo;
import com.jobpulse.JobPulse.services.JobPulseAgent;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AgentController {

	private final JobPulseAgent agent;
	private final JobRepo jobRepo;
	private final JobMatchRepo jobmatchrepo;

	@PostMapping("/agent/run")
	public ResponseEntity<Map<String, String>> runAgent(@RequestBody Map<String, String> body) {
		String query = body.getOrDefault("query", "find jobs");
		String userIdStr = body.get("userId");

		if (userIdStr == null || userIdStr.isBlank()) {
			return ResponseEntity.badRequest().body(Map.of("error", "userId required"));
		}

		try {
			UUID userId = UUID.fromString(userIdStr);
			String result = agent.run(userId, query);
			return ResponseEntity.ok(Map.of("result", result != null ? result : "No result"));
		} catch (Exception e) {
			return ResponseEntity.ok(Map.of("result", "Error: " + e.getMessage()));
		}
	}

	@GetMapping("/jobs")
	public ResponseEntity<List<Job>> getAllJobs() {
		return ResponseEntity.ok(jobRepo.findAll());
	}

	@PostMapping("/matches/myjobs")
	public ResponseEntity<?> getAllocateJobs(@RequestBody Map<String, String> body) {
		UUID userid = UUID.fromString(body.get("userId"));
		List<JobMatch> matches = jobmatchrepo.findByUser_Id(userid);
		if (matches.isEmpty()) {
			return ResponseEntity.status(404)
					.body(Map.of("error", "You don't have any matching jobs. Try running the agent once."));
		}
		return ResponseEntity.ok(matches);
	}
}