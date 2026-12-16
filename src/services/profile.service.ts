import { profileRepository } from "@/repositories";

export async function getProfileOverviewData() {
  const [currentProfile, suggestedProfiles, matchCandidates] = await Promise.all([
    profileRepository.getCurrentProfile(),
    profileRepository.getSuggestedProfiles(),
    profileRepository.getMatchCandidates(),
  ]);

  return {
    currentProfile,
    suggestedProfiles,
    matchCandidates,
  };
}
