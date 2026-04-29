/**
 * Standardized API response wrapper.
 * Ensures all endpoints return a consistent shape.
 */
class ApiResponse {
  /**
   * @param {number} statusCode - HTTP status code
   * @param {string} message - Human-readable message
   * @param {object|null} data - Response payload
   */
  constructor(statusCode, message, data = null) {
    this.success = statusCode >= 200 && statusCode < 300;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
  }

  /**
   * Send the response via Express res object.
   * @param {import('express').Response} res
   * @returns {import('express').Response}
   */
  send(res) {
    return res.status(this.statusCode).json({
      success: this.success,
      message: this.message,
      data: this.data,
    });
  }

  static ok(res, message, data) {
    return new ApiResponse(200, message, data).send(res);
  }

  static created(res, message, data) {
    return new ApiResponse(201, message, data).send(res);
  }
}

module.exports = ApiResponse;
