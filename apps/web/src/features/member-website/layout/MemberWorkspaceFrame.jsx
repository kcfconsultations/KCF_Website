import React from "react";
import { ButtonLink } from "../components/Button.jsx";
import EmptyState from "../components/EmptyState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import PageHeading from "../components/PageHeading.jsx";

export default function MemberWorkspaceFrame({
  mainId,
  page,
  allowed,
  eyebrow,
  badge,
  badgeTone,
  loadError,
  onRetryLoad,
  loading = false,
  loadingLabel = "Loading workspace…",
  missingIcon,
  missingTitle = "This workspace page was not found",
  missingBody = "Return to your workspace overview to continue.",
  fallbackTo,
  fallbackLabel = "Return to overview",
  restrictedIcon,
  restrictedTitle = "Restricted workspace section",
  restrictedBody = "Your current account role does not have permission to view this section.",
  showRestrictedFallback = true,
  pagination = null,
  footerLeft,
  footerRight,
  children,
}) {
  return (
    <main id={mainId} tabIndex={-1}>
      {!page ? (
        <EmptyState
          icon={missingIcon}
          headingLevel="h1"
          title={missingTitle}
          action={
            fallbackTo ? (
              <p style={{ marginTop: 14 }}>
                <ButtonLink to={fallbackTo} variant="primary">
                  {fallbackLabel}
                </ButtonLink>
              </p>
            ) : null
          }
        >
          {missingBody}
        </EmptyState>
      ) : !allowed ? (
        <EmptyState
          icon={restrictedIcon}
          headingLevel="h1"
          title={restrictedTitle}
          action={
            showRestrictedFallback && fallbackTo ? (
              <p style={{ marginTop: 14 }}>
                <ButtonLink to={fallbackTo} variant="primary">
                  {fallbackLabel}
                </ButtonLink>
              </p>
            ) : null
          }
        >
          {restrictedBody}
        </EmptyState>
      ) : (
        <>
          <PageHeading
            eyebrow={eyebrow}
            title={page.label}
            description={page.description}
            badge={badge}
            badgeTone={badgeTone}
          />
          {loadError && (
            <div role="alert" className="member-load-error">
              <strong>{loadError.title || "Workspace data could not be loaded"}</strong>
              <p>{loadError.message || String(loadError)}</p>
              {onRetryLoad && (
                <button type="button" onClick={onRetryLoad}>
                  Try loading again
                </button>
              )}
            </div>
          )}
          {loading ? (
            <LoadingState>{loadingLabel}</LoadingState>
          ) : (
            children
          )}
          {pagination}
        </>
      )}

      <footer className="member-footer">
        <span>{footerLeft}</span>
        <span>{footerRight}</span>
      </footer>
    </main>
  );
}
