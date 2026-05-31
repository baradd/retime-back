export function extractDistinctValues(array: object[], key: string): string[] {
	const distinctKeys: string[] = [];

	array.forEach((elem) => {
		if (!distinctKeys.includes(elem[key])) distinctKeys.push(elem[key]);
	});
	return distinctKeys;
}
