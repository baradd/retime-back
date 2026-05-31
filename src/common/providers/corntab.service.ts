import { Injectable } from '@nestjs/common';
import * as cron from 'cron';
@Injectable()
export class CronJobService {

	startJob(time: string, func: any, timeZone: string) {
		const job = new cron.CronJob(time, func, null, true, timeZone);
		job.start();
		console.log(`A job has been started at ${new Date()}`);
	}
}
