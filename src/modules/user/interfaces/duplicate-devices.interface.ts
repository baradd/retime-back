export interface IDuplicatedDevices {
	deviceId: string;
	os: string;
	name: string;
	users?: [{ fullname: string; registerAt: Date }];
}
