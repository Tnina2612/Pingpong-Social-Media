import * as Sentry from "@sentry/react";

type FeedbackDialog = Awaited<
  ReturnType<NonNullable<ReturnType<typeof Sentry.getFeedback>>["createForm"]>
>;

let activeDialog: FeedbackDialog | null = null;
let pendingDialog: Promise<FeedbackDialog> | null = null;

const applyPingpongModalStyles = () => {
  const shadowRoot = document.getElementById("sentry-feedback")?.shadowRoot;
  if (!shadowRoot) return;

  let style = shadowRoot.querySelector<HTMLStyleElement>("style[data-pingpong-feedback-modal]");
  if (!style) {
    style = document.createElement("style");
    style.dataset.pingpongFeedbackModal = "true";
    style.textContent = `
      .dialog {
        background-color: rgba(33, 49, 69, 0.55);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
      }

      .dialog__position {
        inset: 0;
        box-sizing: border-box;
        width: 100%;
        max-height: 100dvh;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }

      .dialog__content {
        box-sizing: border-box;
        width: min(100%, 560px);
        max-width: 560px;
        max-height: 92dvh;
        border: 0;
        border-radius: 24px;
        box-shadow: 0 24px 80px rgba(11, 28, 48, 0.28);
      }

      .dialog__title,
      .form__right {
        width: 100%;
      }

      @media (max-width: 600px) {
        .dialog__position {
          inset: 0;
          padding: 16px;
        }
      }
    `;
  }

  // Re-appending keeps the project overrides after Sentry's per-dialog stylesheet.
  shadowRoot.append(style);
};

const removeDialog = (dialog: FeedbackDialog) => {
  dialog.removeFromDom();
  if (activeDialog === dialog) activeDialog = null;
};

export const openSentryFeedback = async (): Promise<boolean> => {
  const feedback = Sentry.getFeedback();
  if (!feedback) return false;

  try {
    if (activeDialog) {
      activeDialog.open();
      return true;
    }

    const dialogPromise =
      pendingDialog ??
      feedback
        .createForm({
          onFormClose: () => {
            if (activeDialog) removeDialog(activeDialog);
          },
          onFormSubmitted: () => {
            if (activeDialog) removeDialog(activeDialog);
          },
        })
        .then((dialog) => {
          activeDialog = dialog;
          dialog.appendToDom();
          applyPingpongModalStyles();
          return dialog;
        })
        .finally(() => {
          pendingDialog = null;
        });
    pendingDialog = dialogPromise;

    const dialog = await dialogPromise;
    dialog.open();
    return true;
  } catch (error) {
    Sentry.captureException(error);
    return false;
  }
};
