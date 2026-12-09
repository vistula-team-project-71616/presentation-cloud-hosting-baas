package com.example.taskmanager;

import java.net.URI;
import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * The REST API of architecture B.
 *
 * GET    /api/tasks            all tasks, optional filter ?status=TODO|IN_PROGRESS|DONE
 * GET    /api/tasks/{id}       one task, 404 if it does not exist
 * GET    /api/tasks/{id}/events  history of one task, 404 if it does not exist
 * POST   /api/tasks            create, 201 with the Location header, 400 if invalid
 * PUT    /api/tasks/{id}       replace, 400 if invalid, 404 if it does not exist
 * DELETE /api/tasks/{id}       delete, 204, 404 if it does not exist
 */
@RestController
@RequestMapping("/api/tasks")
public class TaskController {

	private final TaskService service;

	public TaskController(TaskService service) {
		this.service = service;
	}

	@GetMapping
	public List<Task> list(@RequestParam(required = false) TaskStatus status) {
		return service.list(status);
	}

	@GetMapping("/{id}")
	public Task get(@PathVariable long id) {
		return service.get(id);
	}

	@GetMapping("/{id}/events")
	public List<TaskEvent> history(@PathVariable long id) {
		return service.history(id);
	}

	@PostMapping	public ResponseEntity<Task> create(@Valid @RequestBody TaskRequest request) {
		Task created = service.create(request);
		return ResponseEntity.created(URI.create("/api/tasks/" + created.id())).body(created);
	}

	@PutMapping("/{id}")
	public Task update(@PathVariable long id, @Valid @RequestBody TaskRequest request) {
		return service.update(id, request);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable long id) {
		service.delete(id);
		return ResponseEntity.noContent().build();
	}

}
