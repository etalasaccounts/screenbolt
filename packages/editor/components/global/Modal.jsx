import React, { useState, useEffect, useContext, useCallback } from "react";
import * as AlertDialog from "@radix-ui/react-alert-dialog";

import { ContentStateContext } from "../../context/ContentState";

const Modal = (props) => {
  const [contentState, setContentState] = useContext(ContentStateContext);
  const [title, setTitle] = useState("Test");
  const [description, setDescription] = useState("Description here");
  const [button1, setButton1] = useState("Submit");
  const [button2, setButton2] = useState("Cancel");
  const [trigger, setTrigger] = useState(() => {});
  const [trigger2, setTrigger2] = useState(() => {});
  const [showModal, setShowModal] = useState(false);
  const [image, setImage] = useState(null);
  const [learnmore, setLearnMore] = useState(null);
  const [learnMoreLink, setLearnMoreLink] = useState(() => {});
  const [sideButton, setSideButton] = useState(false);
  const [sideButtonAction, setSideButtonAction] = useState(() => {});

  const openModal = useCallback(
    (
      title,
      description,
      button1,
      button2,
      action,
      action2,
      image = null,
      learnMore = null,
      learnMoreLink = null,
      // Callers still pass whether the button is safe. Every button has the same color now.
      _colorSafe = false,
      sideButton = false,
      sideButtonAction = () => {}
    ) => {
      // Surface which error/info modal the user saw (title is i18n-resolved here).
      try {
        chrome.runtime
          .sendMessage({
            type: "diag-forward",
            event: "sandbox-modal-open",
            data: {
              title: typeof title === "string" ? title.slice(0, 120) : null,
              description: String(description || "").slice(0, 240),
            },
          })
          .catch(() => {});
      } catch {}
      setTitle(title);
      setDescription(description);
      setButton1(button1);
      setButton2(button2);
      setShowModal(true);
      setTrigger(() => action);
      setTrigger2(() => action2);
      setImage(image);
      setLearnMore(learnMore);
      setLearnMoreLink(() => learnMoreLink);
      setSideButton(sideButton);
      setSideButtonAction(() => sideButtonAction);
    }
  );

  useEffect(() => {
    setContentState((prevContentState) => ({
      ...prevContentState,
      openModal: openModal,
    }));

    return () => {
      setContentState((prevContentState) => ({
        ...prevContentState,
        openModal: null,
      }));
    };
  }, []);

  return (
    <AlertDialog.Root
      open={showModal}
      onOpenChange={(open) => {
        setShowModal(open);
      }}
    >
      <AlertDialog.Trigger asChild />
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="ed-dialog-back" />
        <AlertDialog.Content className="ed-dialog">
          <AlertDialog.Title>
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description>
            {description}
            {learnmore && " "}
            {learnmore && (
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  learnMoreLink();
                }}
                target="_blank"
              >
                {learnmore}
              </a>
            )}
          </AlertDialog.Description>
          <div className="ed-row ed-dialog-buttons">
            {sideButton && (
              <button
                className="ed-button ed-button--plain"
                onClick={() => {
                  sideButtonAction();
                  setShowModal(false);
                }}
              >
                {sideButton}
              </button>
            )}
            {button2 && (
              <AlertDialog.Cancel asChild>
                <button className="ed-button ed-button--fog" onClick={() => trigger2()}>
                  {button2}
                </button>
              </AlertDialog.Cancel>
            )}
            {button1 && (
              <AlertDialog.Action asChild>
                <button
                  className="ed-button ed-button--ink"
                  onClick={() => trigger()}
                >
                  {button1}
                </button>
              </AlertDialog.Action>
            )}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
};

export default Modal;
