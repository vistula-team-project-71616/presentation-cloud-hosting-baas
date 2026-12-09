package com.example.taskmanager;

import java.util.Map;

/**
 * The JSON body of every error answer of the API.
 * fieldErrors is filled only for validation errors: field name to message.
 */
public record ErrorResponse(int status, String error, String message, Map<String, String> fieldErrors) {
}
