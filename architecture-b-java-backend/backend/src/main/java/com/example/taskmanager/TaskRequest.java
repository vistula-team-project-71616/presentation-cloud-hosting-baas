package com.example.taskmanager;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * The body of POST and PUT requests. The client never sends the id or the
 * creation time; the server decides those. The annotations are the validation
 * rules, checked before the controller method runs.
 */
public record TaskRequest(
		@NotBlank(message = "Title is required")
		@Size(max = 100, message = "Title can have at most 100 characters")
		String title,

		@Size(max = 1000, message = "Description can have at most 1000 characters")
		String description,

		TaskStatus status,

		LocalDate dueDate) {
}
