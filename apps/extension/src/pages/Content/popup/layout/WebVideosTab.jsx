import React from "react";
import { WEB_APP_URL } from "../../../Background/webApp/config";
import { NeedsAccount, Panel, PanelButton } from "./AccountPanel";

const t = (key) => chrome.i18n.getMessage(key);

/** The videos live in the web app, so this leads there. */
const WebVideosTab = ({ account }) => (
  <NeedsAccount account={account}>
    <Panel title={t("webVideosTitle")} text={t("webVideosText")}>
      <PanelButton
        onClick={() => window.open(`${WEB_APP_URL}/d`, "_blank", "noopener")}
      >
        {t("webVideosOpen")}
      </PanelButton>
    </Panel>
  </NeedsAccount>
);

export default WebVideosTab;
