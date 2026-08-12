import {
  Injectable,
  type BeforeApplicationShutdown,
  type OnApplicationBootstrap,
} from '@nestjs/common';

@Injectable()
export class ReportingReadinessStateService
  implements OnApplicationBootstrap, BeforeApplicationShutdown
{
  private acceptingRequests = false;

  onApplicationBootstrap(): void {
    this.acceptingRequests = true;
  }

  beforeApplicationShutdown(): void {
    this.acceptingRequests = false;
  }

  isAcceptingRequests(): boolean {
    return this.acceptingRequests;
  }
}
