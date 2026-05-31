export function isIPIn192_168_Range(ip) {
	// Split the IP address into octets
	const octets = ip.split('.');

	// Check if it has 4 octets
	if (octets.length !== 4) {
		return false;
	}

	// Check if the first two octets are 192 and 168
	if (octets[0] === '192' && octets[1] === '168') {
		return true;
	}

	return false;
}
