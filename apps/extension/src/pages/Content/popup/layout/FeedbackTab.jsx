import React, { useContext, useState } from "react";
import { contentStateContext } from "../../context/ContentState";
import { findWebsite } from "../../feedback/findWebsite";
import { startPointing } from "../../feedback/pointer";
import { NeedsAccount, Panel, PanelButton } from "./AccountPanel";

const t = (key, ...values) => chrome.i18n.getMessage(key, values);

const FeedbackTab = ({ account }) => (
  <NeedsAccount account={account}>
    <FeedbackForPage account={account} />
  </NeedsAccount>
);

const FeedbackForPage = ({ account }) => {
  const [, setContentState] = useContext(contentStateContext);
  const [isBusy, setBusy] = useState(false);

  // Chrome shows the extension's own page when it can't touch the one that is open.
  if (!/^https?:$/.test(window.location.protocol)) {
    return <Panel title={t("feedbackNotHereTitle")} text={t("feedbackNotHereText")} />;
  }

  const run = async (action) => {
    setBusy(true);
    await action();
    setBusy(false);
  };
  const { hostname } = window.location;
  const found = findWebsite(account.account, hostname);
  const current = account.account.workspaces.find(
    ({ id }) => id === account.account.workspaceId,
  );
  const problem = account.error && (
    <div className="account-error" role="alert">
      {account.error}
    </div>
  );

  if (!found) {
    return (
      <Panel
        title={t("feedbackNewTitle")}
        text={t("feedbackNewText", hostname, current?.name || "")}
      >
        {problem}
        <PanelButton
          disabled={isBusy}
          onClick={() => run(() => account.addWebsite(window.location.origin))}
        >
          {t("feedbackAddWebsite")}
        </PanelButton>
      </Panel>
    );
  }
  if (!found.isHere) {
    return (
      <Panel
        title={t("feedbackElsewhereTitle", found.workspace.name)}
        text={t("feedbackElsewhereText")}
      >
        {problem}
        <PanelButton
          disabled={isBusy}
          onClick={() => run(() => account.switchWorkspace(found.workspace.id))}
        >
          {t("feedbackSwitch")}
        </PanelButton>
      </Panel>
    );
  }
  return (
    <Panel title={found.website.name} text={t("feedbackReadyText")}>
      <PanelButton
        onClick={() => {
          setContentState((previous) => ({
            ...previous,
            showExtension: false,
            showPopup: false,
          }));
          startPointing(found.website);
        }}
      >
        {t("feedbackPoint")}
      </PanelButton>
    </Panel>
  );
};

export default FeedbackTab;
