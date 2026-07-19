import { getTeamRscRouteOptions } from '../../../composition/rsc/team-rsc.composition.js';
import { handleTeamRscRoute } from './server/team-rsc.route.js';

export default async function handler(request: Request): Promise<Response> {
  return handleTeamRscRoute(request, await getTeamRscRouteOptions());
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
