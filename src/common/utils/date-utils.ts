import * as moment from 'moment-jalaali';

export function gregorianToJalaali(gregorianDate: string): string {
	const jalaaliDate = moment(gregorianDate, 'YYYY-MM-DD').format(
		'jYYYY-jMM-jDD',
	);
	return jalaaliDate;
}

export function calculateTimeDifference(time1: string, time2: string) {
	const [hours1, minutes1, seconds1] = time1.split(':').map(Number);
	const [hours2, minutes2, seconds2] = time2.split(':').map(Number);

	const date1 = new Date(0, 0, 0, hours1, minutes1, seconds1);
	const date2 = new Date(0, 0, 0, hours2, minutes2, seconds2);

	const timeDifferenceMs = date2.getTime() - date1.getTime();

	const hoursDiff = Math.floor(timeDifferenceMs / 3600000);
	const minutesDiff = Math.floor((timeDifferenceMs % 3600000) / 60000);
	const secondsDiff = Math.floor((timeDifferenceMs % 60000) / 1000);

	const formattedTimeDifference = `${String(hoursDiff).padStart(
		2,
		'0',
	)}:${String(minutesDiff).padStart(2, '0')}:${String(secondsDiff).padStart(
		2,
		'0',
	)}`;
	return formattedTimeDifference;
}

// Function to pad a number with a leading zero if needed
function padZero(num: number) {
	return (num < 10 ? '0' : '') + num;
}

export function addTwoTimeStrings(timeStr1: string, timeStr2: string) {
	function parseDuration(timeStr: string) {
		// Match optional negative sign, hours, minutes, seconds
		const match = timeStr.match(/^(-)?(\d+):(\d+):(\d+)$/);
		if (!match) throw new Error('Invalid time format');
		const [, neg, h, m, s] = match;
		let totalSeconds = parseInt(h) * 3600 + parseInt(m) * 60 + parseInt(s);
		if (neg) totalSeconds = -totalSeconds;
		return totalSeconds;
	}

	function formatDuration(totalSeconds: number) {
		const sign = totalSeconds < 0 ? '-' : '';
		totalSeconds = Math.abs(totalSeconds);
		const hours = Math.floor(totalSeconds / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		const seconds = totalSeconds % 60;
		return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(
			2,
			'0',
		)}:${String(seconds).padStart(2, '0')}`;
	}

	const totalSeconds = parseDuration(timeStr1) + parseDuration(timeStr2);
	return formatDuration(totalSeconds);
}

export function compareTimes(time1: string, time2: string) {
	const date1 = new Date(`2000-01-01T${time1}`);
	const date2 = new Date(`2000-01-01T${time2}`);

	return date2 > date1;
}

export function getDatesBetween(startDate: any, endDate: any) {
	const dates = [];

	let currentDate = new Date(startDate);
	endDate = new Date(endDate);

	while (currentDate <= endDate) {
		dates.push(currentDate.toISOString().slice(0, 10)); // Convert Date to yyyy-mm-dd format
		currentDate.setDate(currentDate.getDate() + 1);
	}

	return dates;
}

export function checkOfficePresence(
	entryExitTimes: string[],
	startTime: string,
	endTime: string,
): boolean {
	// Initialize a flag to check if you were in the office during the time range
	let inOffice = false;

	// Iterate through the entryExitTimes array
	for (let i = 0; i < entryExitTimes.length; i += 2) {
		const entryTime = entryExitTimes[i];
		const exitTime = entryExitTimes[i + 1];

		// Check if the entry and exit times fall within the given time range
		if (entryTime < endTime && exitTime > startTime) {
			// You were in the office for at least 1 minute during the time range
			inOffice = true;
			break; // No need to continue checking
		}
	}

	// Return "yes" if you were in the office, "no" otherwise
	return inOffice ? true : false;
}

function formatUnit(value: number) {
	const sign = value < 0 ? '-' : '';
	const absValue = Math.abs(value);
	return sign + String(absValue).padStart(2, '0');
}

export function subtractDurations(timeString1: string, timeString2: string) {
	let [h1, m1, s1] = timeString1.split(':').map(Number);
	let [h2, m2, s2] = timeString2.split(':').map(Number);
	h1 = Math.abs(h1);
	h2 = Math.abs(h2);
	// Convert both times to total seconds
	const total1 = h1 * 3600 + m1 * 60 + s1;
	const total2 = h2 * 3600 + m2 * 60 + s2;

	// Calculate the difference
	let diff = total1 - total2;
	const sign = diff < 0 ? '-' : '';
	diff = Math.abs(diff);

	// Convert back to hours, minutes, seconds
	const hours = Math.floor(diff / 3600);
	const minutes = Math.floor((diff % 3600) / 60);
	const seconds = diff % 60;

	return `${sign}${formatUnit(hours)}:${formatUnit(minutes)}:${formatUnit(
		seconds,
	)}`;
}

export function getTehranCurrentDateString(): string {
	const nowInTehran = new Date(
		new Date().toLocaleString('en-US', { timeZone: 'Asia/Tehran' }),
	);
	//get current date
	const year = nowInTehran.getFullYear();
	const month = nowInTehran.getMonth() + 1; // Months are zero-based, so add 1
	const day = nowInTehran.getDate();
	const currentDate = `${year}-${month.toString().padStart(2, '0')}-${day
		.toString()
		.padStart(2, '0')}`;
	return currentDate;
}

export function getTehranCurrentTimeString(): string {
	// Create a new Date object
	let date = new Date();

	// Get the time offset in milliseconds for Tehran (UTC+3:30) and apply it
	let tehranOffset = 3.5 * 60; // Tehran is UTC+3:30
	let localOffset = date.getTimezoneOffset(); // Local offset in minutes

	// Calculate the current time in Tehran
	let tehranTime = new Date(
		date.getTime() + (tehranOffset - localOffset) * 60000,
	);

	// Format the date and time as 'YYYY-MM-DD HH:MM:SS'
	let year = tehranTime.getFullYear();
	let month = ('0' + (tehranTime.getMonth() + 1)).slice(-2);
	let day = ('0' + tehranTime.getDate()).slice(-2);
	let hours = ('0' + tehranTime.getHours()).slice(-2);
	let minutes = ('0' + tehranTime.getMinutes()).slice(-2);
	let seconds = ('0' + tehranTime.getSeconds()).slice(-2);

	return `${hours}:${minutes}:00`;
}

export function checkTimeFormat(time: string) {
	const timeRegex = /(?:[01]\d|2[0-3]):(?:[0-5]\d):(?:[0-5]\d)/;
	return time.match(timeRegex);
}

export function calculateDateDifference(dateTime1: string, dateTime2: string) {
	const date1 = new Date(dateTime1);
	const date2 = new Date(dateTime2);

	const differenceInMilliseconds = Math.abs(date2.getTime() - date1.getTime());

	//convert millisecond to hours
	const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60);

	return differenceInHours;
}
