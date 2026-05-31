import { Injectable, OnModuleInit } from '@nestjs/common';
import { WebSocketServer, Server } from 'ws';
import { AttendanceService } from './attendance.service';
import { HttpAdapterHost } from '@nestjs/core';

@Injectable()
export class AttendanceGateway implements OnModuleInit {
	private wss: WebSocketServer;

	constructor(
		private readonly attendanceService: AttendanceService,
		private readonly adapterHost: HttpAdapterHost,
	) {}

	onModuleInit() {
		const httpServer = this.adapterHost.httpAdapter.getHttpServer();
		this.wss = new Server({ server: httpServer });

		console.log('Raw WebSocket server started on port 7789');

		this.wss.on('connection', (ws, req) => {
			console.log('Device connected:', req.socket.remoteAddress);

			ws.on('message', async (message) => {
				try {
					const data = JSON.parse(message.toString());
					console.log('Received:', data);

					if (data.cmd === 'reg') {
						// Example: respond to registration
						ws.send(
							JSON.stringify({
								ret: 'reg',
								result: true,
								cloudtime: new Date().toISOString(),
								nosenduser: true,
							}),
						);
					} else if (data.cmd === 'sendlog') {
						console.log('oomadi to');

						await this.attendanceService.recordByTiamDevice(data);
						ws.send(
							JSON.stringify({
								ret: 'sendlog',
								result: true,
								count: data.count,
								logindex: data.logindex,
								cloudtime: new Date().toISOString(),
								access: 1,
							}),
						);
					}
				} catch (err) {
					console.error('Invalid JSON or message handling error:', err);
				}
			});

			ws.on('close', () => console.log('Device disconnected'));
		});
		this.wss.on('connect_error', (e) => {
			console.log(e);
		});
	}
}
