package com.example.taskmanager;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.Map;

import javax.sql.DataSource;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET /api/info shows which database the backend is connected to.
 * It returns the product name only: no URL, no user name, no password.
 */
@RestController
public class InfoController {

	private final DataSource dataSource;

	public InfoController(DataSource dataSource) {
		this.dataSource = dataSource;
	}

	@GetMapping("/api/info")
	public Map<String, String> info() throws SQLException {
		try (Connection connection = dataSource.getConnection()) {
			return Map.of(
					"application", "task-manager-backend",
					"database", connection.getMetaData().getDatabaseProductName());
		}
	}

}
