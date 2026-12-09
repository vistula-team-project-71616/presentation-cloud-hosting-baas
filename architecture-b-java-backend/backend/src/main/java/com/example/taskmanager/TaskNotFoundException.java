package com.example.taskmanager;

/** Thrown when no task has the requested id. Becomes HTTP 404. */
public class TaskNotFoundException extends RuntimeException {

	public TaskNotFoundException(long id) {
		super("Task " + id + " was not found");
	}

}
