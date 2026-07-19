import { getWorkspaceRscRouteOptions } from '../../../composition/rsc/workspace-rsc.composition.js';
import { handleProjectSnapshotRoute } from './server/project-snapshot.route.js';
import { handleWorkspaceRscRoute } from './server/workspace-rsc.route.js';

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const options = await getWorkspaceRscRouteOptions();

  if (url.pathname === '/workspace/project-snapshot') {
    return handleProjectSnapshotRoute(url, options.projectSnapshot);
  }

  return handleWorkspaceRscRoute(url, options.workspace);
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
