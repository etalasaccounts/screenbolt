const withoutWww = (host) => host.replace(/^www\./, "");

/**
 * Where the page that is open belongs.
 *
 * @param {{ workspaceId: string, workspaces: { id: string, name: string }[],
 *   websites: { id: string, workspaceId: string, name: string, hosts: string[] }[] }} account
 * @param {string} host
 * @returns {{ website: object, workspace: { id: string, name: string }, isHere: boolean } | null}
 *   null when no workspace has it. `isHere` is false when another workspace has it.
 */
export const findWebsite = ({ workspaceId, workspaces, websites }, host) => {
  const matches = websites.filter(({ hosts }) =>
    hosts.some((known) => withoutWww(known) === withoutWww(host)),
  );
  const website =
    matches.find((one) => one.workspaceId === workspaceId) || matches[0];
  const workspace = workspaces.find((one) => one.id === website?.workspaceId);
  if (!website || !workspace) return null;
  return { website, workspace, isHere: workspace.id === workspaceId };
};
