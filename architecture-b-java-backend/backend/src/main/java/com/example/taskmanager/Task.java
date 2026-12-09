package com.example.taskmanager;

import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * A task as it is returned by the API. The first six values are columns of
 * backend_tasks; changeCount is counted from the related backend_task_events rows.
 */
public record Task(
		Long id,
		String title,
		String description,
		TaskStatus status,
		LocalDate dueDate,
		OffsetDateTime createdAt,
		int changeCount) {
}