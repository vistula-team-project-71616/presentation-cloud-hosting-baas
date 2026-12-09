package com.example.taskmanager;

import java.time.LocalDate;
import java.time.OffsetDateTime;

/** A task as it is stored in the database and returned by the API. */
public record Task(
		Long id,
		String title,
		String description,
		TaskStatus status,
		LocalDate dueDate,
		OffsetDateTime createdAt) {
}
