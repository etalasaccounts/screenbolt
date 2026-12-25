import React, { useState } from "react";

const t = (key, ...values) => chrome.i18n.getMessage(key, values);

/** A title, a few words and what to do next. */
export const Panel = ({ title, text, children }) => (
  <div className="account-panel">
    <div className="account-title">{title}</div>
    <div className="account-text">{text}</div>
    {children}
  </div>
);

export const PanelButton = ({ isQuiet = false, ...props }) => (
  <button
    type="button"
    className={isQuiet ? "account-button quiet" : "account-button"}
    {...props}
  />
);

/** What stands in the popup until this browser is connected. Shows `children` when it is. */
export const NeedsAccount = ({ account, children }) => {
  if (account.state === "loading") {
    return <div className="account-panel" aria-busy="true" />;
  }
  if (account.state === "approving") {
    return (
      <Panel title={t("accountApproveTitle")} text={t("accountApproveText")}>
        <PanelButton isQuiet onClick={account.connect}>
          {t("accountApproveAgain")}
        </PanelButton>
      </Panel>
    );
  }
  if (account.state === "disconnected") {
    return (
      <Panel title={t("accountConnectTitle")} text={t("accountConnectText")}>
        <PanelButton onClick={account.connect}>{t("accountConnect")}</PanelButton>
      </Panel>
    );
  }
  if (account.state === "offline") {
    return (
      <Panel title={t("accountOfflineTitle")} text={t("accountOfflineText")}>
        <PanelButton onClick={account.retry}>{t("accountRetry")}</PanelButton>
      </Panel>
    );
  }
  return children;
};

/** Where recordings and comments of this browser go. */
export const WorkspaceSwitch = ({ account }) => {
  const [isOpen, setOpen] = useState(false);
  if (account.state !== "ready") return null;
  const { workspaces, workspaceId } = account.account;
  const current = workspaces.find(({ id }) => id === workspaceId);
  if (!current) return null;

  return (
    <div className="workspace-switch">
      {isOpen && (
        <div className="workspace-menu">
          {workspaces.map(({ id, name }) => (
            <button
              type="button"
              key={id}
              aria-pressed={id === workspaceId}
              onClick={() => {
                setOpen(false);
                if (id !== workspaceId) account.switchWorkspace(id);
              }}
            >
              {name}
              {id === workspaceId && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="workspace-current"
        aria-expanded={isOpen}
        disabled={workspaces.length < 2}
        onClick={() => setOpen(!isOpen)}
      >
        <span>
          {t("workspaceSavesTo")} <b>{current.name}</b>
        </span>
        {workspaces.length > 1 && <span aria-hidden="true">⇅</span>}
      </button>
    </div>
  );
};
