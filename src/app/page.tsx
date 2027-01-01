"use client";

import { useState } from "react";
import { GoogleSignInCard } from "@/components/auth/GoogleSignInCard";
import { AppHeader } from "@/components/layout/AppHeader";
import { PreferenceCatalogSection } from "@/components/preferences/PreferenceCatalogSection";
import { RiderProfileCard } from "@/components/rider/RiderProfileCard";
import { CompletedRidesSection } from "@/components/rides/CompletedRidesSection";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { useBackendHealth } from "@/hooks/useBackendHealth";
import { useRideCatalog } from "@/hooks/useRideCatalog";
import { useRiderSession } from "@/hooks/useRiderSession";
import type { RiderProfile, UpdateRiderPayload } from "@/types/rider";

function toDraft(rider: RiderProfile | null): UpdateRiderPayload {
  return {
    username: rider?.username ?? "",
    displayName: rider?.displayName ?? "",
    bikeModel: rider?.bikeModel ?? "",
  };
}

export default function HomePage() {
  const { health, isChecking, error: healthError, refreshHealth } = useBackendHealth();
  const {
    categories,
    rides,
    activeFilterCode,
    isLoadingCatalog,
    isLoadingRides,
    catalogError,
    toggleFilter,
    clearFilter,
    reloadCatalog,
  } = useRideCatalog();
  const {
    rider,
    selectedOptionIds,
    isRestoringSession,
    isSaving,
    notice,
    dismissNotice,
    signInWithGoogleCredential,
    togglePreferenceOption,
    saveProfileAndPreferences,
    addCustomOption,
    signOut,
  } = useRiderSession();

  // Sync draft form inputs cleanly whenever the loaded rider record changes (no useEffect needed)
  const riderSyncKey = rider
    ? `${rider.id}:${rider.username}:${rider.displayName ?? ""}:${rider.bikeModel ?? ""}`
    : "guest";
  const [lastSyncKey, setLastSyncKey] = useState<string>(riderSyncKey);
  const [profileDraft, setProfileDraft] = useState<UpdateRiderPayload>(() =>
    toDraft(rider)
  );

  if (lastSyncKey !== riderSyncKey) {
    setLastSyncKey(riderSyncKey);
    setProfileDraft(toDraft(rider));
  }

  const handleSaveAll = () => {
    void saveProfileAndPreferences(profileDraft);
  };

  return (
    <main className="mx-auto max-w-5xl space-y-7 px-4 py-10 sm:px-6 sm:py-14">
      <AppHeader
        health={health}
        isChecking={isChecking}
        error={healthError}
        onRefresh={() => void refreshHealth()}
      />

      {notice ? (
        <AlertBanner
          kind={notice.kind}
          message={notice.message}
          onDismiss={dismissNotice}
        />
      ) : null}

      {catalogError ? (
        <AlertBanner kind="error" message={catalogError} />
      ) : null}

      {rider ? (
        <RiderProfileCard
          rider={rider}
          draft={profileDraft}
          isSaving={isSaving}
          onDraftChange={setProfileDraft}
          onSave={handleSaveAll}
          onSignOut={signOut}
        />
      ) : (
        <GoogleSignInCard
          isRestoringSession={isRestoringSession}
          onCredential={(credential) => void signInWithGoogleCredential(credential)}
        />
      )}

      <PreferenceCatalogSection
        categories={categories}
        isLoading={isLoadingCatalog}
        isSignedIn={Boolean(rider)}
        isSaving={isSaving}
        selectedOptionIds={selectedOptionIds}
        activeFilterCode={activeFilterCode}
        onToggleRiderOption={togglePreferenceOption}
        onToggleRideFilter={(code) => void toggleFilter(code)}
        onSavePreferences={handleSaveAll}
        onAddCustomOption={(categoryCode, optionName) =>
          addCustomOption(categoryCode, optionName, reloadCatalog)
        }
      />

      <CompletedRidesSection
        rides={rides}
        isLoading={isLoadingRides}
        activeFilterCode={activeFilterCode}
        onSelectTagFilter={(code) => void toggleFilter(code)}
        onClearFilter={() => void clearFilter()}
      />
    </main>
  );
}
