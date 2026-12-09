package com.example.taskmanager;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * Turns exceptions into JSON error answers with the right HTTP status.
 * The client gets a short message. Details such as SQL errors stay in the
 * server log and are never sent to the browser.
 */
@RestControllerAdvice
public class ApiExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

	// 404: no task with this id
	@ExceptionHandler(TaskNotFoundException.class)
	public ResponseEntity<ErrorResponse> handleNotFound(TaskNotFoundException e) {
		return error(HttpStatus.NOT_FOUND, e.getMessage(), Map.of());
	}

	// 400: the body broke a validation rule of TaskRequest
	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ErrorResponse> handleInvalid(MethodArgumentNotValidException e) {
		Map<String, String> fieldErrors = new LinkedHashMap<>();
		for (FieldError fieldError : e.getBindingResult().getFieldErrors()) {
			fieldErrors.putIfAbsent(fieldError.getField(), fieldError.getDefaultMessage());
		}
		return error(HttpStatus.BAD_REQUEST, "Validation failed", fieldErrors);
	}

	// 400: the body is missing, is not valid JSON, or has an unknown status or a wrong date
	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ErrorResponse> handleBadJson(HttpMessageNotReadableException e) {
		return error(HttpStatus.BAD_REQUEST,
				"Request body is missing or cannot be read. Check the JSON, the status and the date format.",
				Map.of());
	}

	// 400: the id in the URL is not a number, or the status filter is not a known status
	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	public ResponseEntity<ErrorResponse> handleWrongType(MethodArgumentTypeMismatchException e) {
		return error(HttpStatus.BAD_REQUEST, "Parameter '" + e.getName() + "' has a wrong value", Map.of());
	}

	// 503: the database cannot be reached
	@ExceptionHandler({ CannotGetJdbcConnectionException.class, DataAccessResourceFailureException.class })
	public ResponseEntity<ErrorResponse> handleDatabaseDown(RuntimeException e) {
		log.error("database is not available", e);
		return error(HttpStatus.SERVICE_UNAVAILABLE, "The database is not available, try again later", Map.of());
	}

	private ResponseEntity<ErrorResponse> error(HttpStatus status, String message, Map<String, String> fieldErrors) {
		ErrorResponse body = new ErrorResponse(status.value(), status.getReasonPhrase(), message, fieldErrors);
		return ResponseEntity.status(status).body(body);
	}

}
