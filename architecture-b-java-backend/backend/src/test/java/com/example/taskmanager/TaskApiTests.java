package com.example.taskmanager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests of the REST API against a real SQL database: in-memory H2 by default,
 * PostgreSQL when DB_URL points to one. The whole path runs: controller,
 * validation, service, repository, SQL. Every test is rolled back, so the
 * tests do not change the data for each other.
 */
@SpringBootTest
@Transactional
public class TaskApiTests {

	private static final String ALLOWED_ORIGIN = "http://localhost:5502";

	@Autowired
	private WebApplicationContext context;

	@Autowired
	private TaskRepository repository;

	@Value("${spring.datasource.url}")
	private String databaseUrl;

	private MockMvc mockMvc;

	@BeforeEach
	public void setup() {
		this.mockMvc = MockMvcBuilders.webAppContextSetup(this.context).build();
	}

	@Test
	public void shouldReturnEmptyListWhenThereAreNoTasks() throws Exception {
		mockMvc.perform(get("/api/tasks"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	public void shouldCreateTask() throws Exception {
		mockMvc.perform(post("/api/tasks")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"  Buy milk  ","description":"2 litres","dueDate":"2026-12-24"}"""))
			.andExpect(status().isCreated())
			.andExpect(header().string(HttpHeaders.LOCATION, startsWith("/api/tasks/")))
			.andExpect(jsonPath("$.id").isNumber())
			.andExpect(jsonPath("$.title").value("Buy milk"))
			.andExpect(jsonPath("$.description").value("2 litres"))
			.andExpect(jsonPath("$.status").value("TODO"))
			.andExpect(jsonPath("$.dueDate").value("2026-12-24"))
			.andExpect(jsonPath("$.createdAt").exists());
	}

	@Test
	public void shouldRejectTaskWithoutTitle() throws Exception {
		mockMvc.perform(post("/api/tasks")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"   "}"""))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.status").value(400))
			.andExpect(jsonPath("$.message").value("Validation failed"))
			.andExpect(jsonPath("$.fieldErrors.title").value("Title is required"));
	}

	@Test
	public void shouldRejectTooLongTitle() throws Exception {
		String longTitle = "x".repeat(101);
		mockMvc.perform(post("/api/tasks")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"title\":\"" + longTitle + "\"}"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fieldErrors.title").exists());
	}

	@Test
	public void shouldRejectUnknownStatus() throws Exception {
		mockMvc.perform(post("/api/tasks")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"Task","status":"LATER"}"""))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.status").value(400));
	}

	@Test
	public void shouldRejectBrokenJson() throws Exception {
		mockMvc.perform(post("/api/tasks")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"title\":"))
			.andExpect(status().isBadRequest());
	}

	@Test
	public void shouldReturnTaskById() throws Exception {
		long id = repository.insert("Write report", null, TaskStatus.IN_PROGRESS, null);

		mockMvc.perform(get("/api/tasks/" + id))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.title").value("Write report"))
			.andExpect(jsonPath("$.status").value("IN_PROGRESS"));
	}

	@Test
	public void shouldReturn404ForMissingTask() throws Exception {
		mockMvc.perform(get("/api/tasks/999999"))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.status").value(404))
			.andExpect(jsonPath("$.message").value("Task 999999 was not found"));
	}

	@Test
	public void shouldReturn400WhenIdIsNotANumber() throws Exception {
		mockMvc.perform(get("/api/tasks/abc"))
			.andExpect(status().isBadRequest());
	}

	@Test
	public void shouldFilterTasksByStatus() throws Exception {
		repository.insert("First", null, TaskStatus.TODO, null);
		repository.insert("Second", null, TaskStatus.DONE, null);
		repository.insert("Third", null, TaskStatus.DONE, null);

		mockMvc.perform(get("/api/tasks"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$", hasSize(3)));

		mockMvc.perform(get("/api/tasks").param("status", "DONE"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$", hasSize(2)));
	}

	@Test
	public void shouldReturn400ForUnknownStatusFilter() throws Exception {
		mockMvc.perform(get("/api/tasks").param("status", "LATER"))
			.andExpect(status().isBadRequest());
	}

	@Test
	public void shouldUpdateTask() throws Exception {
		long id = repository.insert("Old title", "old", TaskStatus.TODO, null);

		mockMvc.perform(put("/api/tasks/" + id)
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"New title","description":"","status":"DONE"}"""))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.title").value("New title"))
			.andExpect(jsonPath("$.description").doesNotExist())
			.andExpect(jsonPath("$.status").value("DONE"));
	}

	@Test
	public void shouldReturn404WhenUpdatingMissingTask() throws Exception {
		mockMvc.perform(put("/api/tasks/999999")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"Anything"}"""))
			.andExpect(status().isNotFound());
	}

	@Test
	public void shouldDeleteTask() throws Exception {
		long id = repository.insert("To delete", null, TaskStatus.TODO, null);

		mockMvc.perform(delete("/api/tasks/" + id))
			.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/tasks/" + id))
			.andExpect(status().isNotFound());
	}

	@Test
	public void shouldReturn404WhenDeletingMissingTask() throws Exception {
		mockMvc.perform(delete("/api/tasks/999999"))
			.andExpect(status().isNotFound());
	}

	@Test
	public void shouldRecordHistoryOfTask() throws Exception {
		String created = mockMvc.perform(post("/api/tasks")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"Write the report"}"""))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.changeCount").value(1))
			.andReturn().getResponse().getContentAsString();
		long id = ((Number) com.jayway.jsonpath.JsonPath.read(created, "$.id")).longValue();

		mockMvc.perform(put("/api/tasks/" + id)
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"Write the report","status":"DONE"}"""))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.changeCount").value(2));

		mockMvc.perform(get("/api/tasks/" + id + "/events"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$", hasSize(2)))
			.andExpect(jsonPath("$[0].event").value("CREATED"))
			.andExpect(jsonPath("$[0].status").value("TODO"))
			.andExpect(jsonPath("$[1].event").value("UPDATED"))
			.andExpect(jsonPath("$[1].status").value("DONE"));
	}

	@Test
	public void shouldListTaskThatHasNoHistory() throws Exception {
		// The LEFT JOIN must keep a task with no events, with a count of zero.
		repository.insert("No history yet", null, TaskStatus.TODO, null);

		mockMvc.perform(get("/api/tasks"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$", hasSize(1)))
			.andExpect(jsonPath("$[0].changeCount").value(0));
	}

	@Test
	public void shouldReturn404ForHistoryOfMissingTask() throws Exception {
		mockMvc.perform(get("/api/tasks/999999/events"))
			.andExpect(status().isNotFound());
	}

	@Test
	public void shouldDeleteHistoryTogetherWithTask() throws Exception {
		long id = repository.insert("To delete", null, TaskStatus.TODO, null);
		repository.insertEvent(id, "CREATED", TaskStatus.TODO);

		mockMvc.perform(delete("/api/tasks/" + id))
			.andExpect(status().isNoContent());

		// The foreign key is declared with ON DELETE CASCADE.
		org.junit.jupiter.api.Assertions.assertEquals(0, repository.findEvents(id).size());
	}

	@Test
	public void shouldAllowCorsPreflightFromConfiguredOrigin() throws Exception {
		mockMvc.perform(options("/api/tasks")
				.header(HttpHeaders.ORIGIN, ALLOWED_ORIGIN)
				.header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
				.header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Content-Type"))
			.andExpect(status().isOk())
			.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ALLOWED_ORIGIN));
	}

	@Test
	public void shouldRejectCorsPreflightFromUnknownOrigin() throws Exception {
		mockMvc.perform(options("/api/tasks")
				.header(HttpHeaders.ORIGIN, "https://evil.example.com")
				.header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
			.andExpect(status().isForbidden())
			.andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
	}

	@Test
	public void shouldReportDatabaseName() throws Exception {
		// The tests run on H2 by default and on PostgreSQL when DB_URL points to one.
		String expected = this.databaseUrl.startsWith("jdbc:postgresql:") ? "PostgreSQL" : "H2";
		mockMvc.perform(get("/api/info"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.database").value(expected));
	}

}
