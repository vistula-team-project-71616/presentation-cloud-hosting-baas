package com.example.taskmanager;

import java.time.OffsetDateTime;

/** One entry in the history of a task: what happened, and the status after it. */
public record TaskEvent(
		Long id,
		String event,
		TaskStatus status,
		OffsetDateTime createdAt) {
}