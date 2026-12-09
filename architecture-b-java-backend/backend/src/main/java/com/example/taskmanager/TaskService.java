package com.example.taskmanager;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business rules of the task manager. The controller handles HTTP, the
 * repository handles SQL, and this class decides what is allowed in between.
 */
@Service
public class TaskService {

	private static final Logger log = LoggerFactory.getLogger(TaskService.class);

	private final TaskRepository repository;

	public TaskService(TaskRepository repository) {
		this.repository = repository;
	}

	public List<Task> list(TaskStatus status) {
		log.info("service: list tasks, status filter = {}", status);
		return status == null ? repository.findAll() : repository.findByStatus(status);
	}

	public Task get(long id) {
		log.info("service: get task {}", id);
		return repository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
	}

	/** The history of one task, oldest entry first. */
	public List<TaskEvent> history(long id) {
		get(id); // 404 when the task does not exist
		return repository.findEvents(id);
	}

	/**
	 * Two INSERT statements in one transaction: the task and the first entry of
	 * its history. If the second one fails, the first one is rolled back.
	 */
	@Transactional
	public Task create(TaskRequest request) {
		TaskStatus status = statusOrDefault(request.status());
		long id = repository.insert(
				request.title().trim(),
				clean(request.description()),
				status,
				request.dueDate());
		repository.insertEvent(id, "CREATED", status);
		log.info("service: created task {}", id);
		return get(id);
	}

	@Transactional
	public Task update(long id, TaskRequest request) {
		TaskStatus status = statusOrDefault(request.status());
		int changedRows = repository.update(
				id,
				request.title().trim(),
				clean(request.description()),
				status,
				request.dueDate());
		if (changedRows == 0) {
			throw new TaskNotFoundException(id);
		}
		repository.insertEvent(id, "UPDATED", status);
		log.info("service: updated task {}", id);
		return get(id);
	}

	@Transactional
	public void delete(long id) {
		if (repository.delete(id) == 0) {
			throw new TaskNotFoundException(id);
		}
		log.info("service: deleted task {}", id);
	}

	/** A new task with no status starts as TODO. */
	private static TaskStatus statusOrDefault(TaskStatus status) {
		return status == null ? TaskStatus.TODO : status;
	}

	/** An empty description is stored as NULL. */
	private static String clean(String text) {
		return text == null || text.isBlank() ? null : text.trim();
	}

}
