package com.jobpulse.JobPulse.entities.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jobpulse.JobPulse.entities.JobMatch;
import com.jobpulse.JobPulse.entities.User;

public interface JobMatchRepo extends JpaRepository<JobMatch, UUID> {
	
    List<JobMatch> findByUser(User user);

    List<JobMatch> findByUser_Id(UUID userId);
}