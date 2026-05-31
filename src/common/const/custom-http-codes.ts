export class CustomHttpCodes {
	// Informational responses (100 – 199)
	static 100: 'Continue';
	static 101: 'Switching Protocols';
	static 102: 'Processing';
	static 103: 'Early Hints';

	// Successful responses (200 – 299)
	static 200: 'OK';
	static 201: 'Created';
	static 202: 'Accepted';
	static 203: 'Non-Authoritative Information';
	static 204: 'No Content';
	static 205: 'Reset Content';
	static 206: 'Partial Content';
	static 207: 'Multi-Status';
	static 208: 'Already Reported';
	static 226: 'IM Used';

	// Redirection messages (300 – 399)
	static 300: 'Multiple Choices';
	static 301: 'Moved Permanently';
	static 302: 'Found';
	static 303: 'See Other';
	static 304: 'Not Modified';
	static 305: 'Use Proxy';
	static 307: 'Temporary Redirect';
	static 308: 'Permanent Redirect';

	// Client error responses (400 – 499)
	static 400: 'Bad Request';
	static 401: 'Unauthorized';
	static 402: 'Payment Required';
	static 403: 'Forbidden';
	static 404: 'Not Found';
	static 405: 'Method Not Allowed';
	static 406: 'Not Acceptable';
	static 407: 'Proxy Authentication Required';
	static 408: 'Request Timeout';
	static 409: 'Conflict';
	static 410: 'Gone';
	static 411: 'Length Required';
	static 412: 'Precondition Failed';
	static 413: 'Payload Too Large';
	static 414: 'URI Too Long';
	static 415: 'Unsupported Media Type';
	static 416: 'Range Not Satisfiable';
	static 417: 'Expectation Failed';
	static 418: "I'm a teapot";
	static 421: 'Misdirected Request';
	static 422: 'Unprocessable Entity';
	static 423: 'Locked';
	static 424: 'Failed Dependency';
	static 426: 'Upgrade Required';
	static 428: 'Precondition Required';
	static 429: 'Too Many Requests';
	static 431: 'Request Header Fields Too Large';
	static 451: 'Unavailable For Legal Reasons';
	/**
	 *! Custom http codes
	 */
	static 4001: 'username, nationalCode or phoneNumber is Exists';
	static 4002: 'Begin time must be lower than end time';
	static 4003: 'Invalid time format';
	static 4004: 'Forbidden leave hour is not in range of this shift';
	static 4005: 'You cannot set an hourly leave in this time range';
	static 4006: 'Description must not be null';
	static 4031: 'You are supposed to be in off or missions';
	static 4032: 'You are not allowed to set attendance for this users';
	static 4033: 'You are not allowed to modify this record';
	static 4034: 'You are not allowed to edit confirmed or rejected requests';
	static 4035: 'Part time staff can not submit any leave request';
	static 4036: 'You are not supposed to attend in office in your selected Dates';
	static 4037: 'You do not have sufficient hours to make a request';
	static 4038: 'You are not allowed to get day off for day that you attended in the office';
	static 4039: 'You do not have sufficient hourly leave to make a request';
	static 40310: 'You are not allowed make a request in these statuses ABSENCE, WORKING, ABANDONED and REJECTED';
	static 40311: 'You are not allowed to make a hourly leave if you don"t have any miss time';
	static 40312: 'You are not allowed to make a request when you were in office';
	static 40313: 'You are not allowed to make daily mission request for days that you attend in office';
	static 40314: 'You have daily request in this day';
	static 40315: 'You have another request with conflict on these times';
	static 40316: 'You are not allowed to create tenant with system type';
	static 40317: 'this role is not your child';
	static 40318: '';
	static 40319: 'You are only allowed to assign parent permissions';
	static 40320: 'this role is not your child';
	static 40321: 'You are not allowed to add child for this tenant';
	static 40322: 'You are not allowed to update this tenant';
	static 40323: 'You are not allowed to edit this user';
	static 40324: 'You are not allowed to set manager and system for user type';
	static 40325: 'You are not allowed to add user for this tenant';
	static 40326: 'You have reached to the maximum number of users for your business';
	static 40327: 'You are only allowed to assign your own roles';
	static 40328: 'This tenant is not your child';
	static 40329: 'You are not allow add working Time regulation for this tenant';
	static 40330: 'You are not allowed to edit this working time regulation';
	static 40331: 'You are not allowed to record manual time';
	static 40332: 'Your IP address is currently not permitted.';
	static 40333: 'Your current device is not recognized as a registered device';
	static 40334: 'Your current location is not within the allowed area';
	static 40335: 'You only allowed to submit extra request for previous days';
	static 4041: 'User not found';
	static 4042: 'Attendance not found';
	static 4043: 'Request not found';
	static 4044: 'no ancestors found';
	static 4045: 'Role not found';
	static 4046: 'working time regulation not found';
	static 4047: 'You cannot edit requests after 48h';
	static 4062: 'Working Time Regulation is Empty';
	static 4091: 'You were at office on this time';
	static 4092: 'Your requests have overlap';

	// Server error responses (500 – 599)
	static 500: 'Internal Server Error';
	static 501: 'Not Implemented';
	static 502: 'Bad Gateway';
	static 503: 'Service Unavailable';
	static 504: 'Gateway Timeout';
	static 505: 'HTTP Version Not Supported';
	static 506: 'Variant Also Negotiates';
	static 507: 'Insufficient Storage';
	static 508: 'Loop Detected';
	static 510: 'Not Extended';
	static 511: 'Network Authentication Required';
}
