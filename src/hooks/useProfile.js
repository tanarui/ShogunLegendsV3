
import { saveProfile, loadProfile, clearProfile } from '../modules/profile.js';
import { GRID_SIZE, PLAYABLE_HERO_KEYS } from '../data/gameData.js';
import { canPlace, getRotatedPoints } from '../utils/gridUtils.js';
import { CHARACTERS, HERO_ID_TO_MBTI, SHAPES } from '../data/gameData.js';
import { createInitialOmyoState } from '../modules/factorReturns.js';
import { t } from '../modules/translations.js';

/**
 * Custom hook for profile management
 */
export const useProfile = ({
  setUserMBTI,
  setFactorScores,
  setFactorReturns,
  setQuizAnswers,
  setPlacedUnits,
  setRecruitGrid,
  setProfileHashcode,
  setPhase,
  setIsPvPMode,
  setPvpHashcode,
  setPvpPlayerHashcode,
  // New Setters
  setResources,
  setHeroStats,
  setConquest,
  setCastle,
  setRelations,
  setAvailablePool,
  setOmyoState,
  language
}) => {
  const handleSaveProfile = (
    userMBTI, factorScores, factorReturns, quizAnswers, placedUnits, recruitGrid,
    resources, heroStats, conquest, castle, relations, omyoState = null, silent = false
  ) => {
    const profile = {
      mbti: userMBTI,
      factorScores,
      factorReturns,
      quizAnswers,
      placedUnits,
      recruitGrid,
      resources,
      heroStats,
      conquest,
      castle,
      relations,
      omyoState
    };
    const hashcode = saveProfile(profile);
    if (hashcode) {
      setProfileHashcode(hashcode);
      if (!silent) {
        alert(`${t('profileSaved', language)} ${hashcode}`);
      }
    }
    return hashcode;
  };

  const handleLoadProfile = () => {
    try {
      const profile = loadProfile();
      if (!profile) {
        alert(t('noSavedProfile', language));
        return;
      }

      try {
        if (setUserMBTI) setUserMBTI(profile.mbti);
        if (setFactorScores) setFactorScores(profile.factorScores || {});
        // Don't load factor returns - they should be generated fresh on deployment
        if (setFactorReturns) setFactorReturns(null);
        if (setQuizAnswers) setQuizAnswers(profile.quizAnswers || {});

        // Load Grand Strategy Data
        if (setResources) setResources(profile.resources || { gold: 0, koku: 100, teaLeaves: 0, socialCapital: 0 });
        if (setHeroStats) setHeroStats(profile.heroStats || {});
        if (setConquest) setConquest(profile.conquest || { nodes: [], captainLevel: 1, stability: 100, gameTime: 0 });
        if (setCastle) setCastle(profile.castle || { grid: [], unlockedSlots: 10, buildings: [] });
        if (setRelations) setRelations(profile.relations || { scores: {}, decayTimer: 0 });
        if (setOmyoState) setOmyoState(profile.omyoState || createInitialOmyoState());

        // Validate and fix placed units - recalculate points if shapes have changed
        let fixedPlacedUnits = [];
        let fixedRecruitGrid = profile.recruitGrid || Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));

        if (profile.placedUnits && profile.placedUnits.length > 0) {
          // Rebuild grid from scratch to ensure consistency
          fixedRecruitGrid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));

          profile.placedUnits.forEach(savedUnit => {
            try {
              // Validate savedUnit structure
              if (!savedUnit || !savedUnit.mbti) {
                console.warn('Invalid saved unit structure:', savedUnit);
                return;
              }

              const currentChar = CHARACTERS[savedUnit.mbti];
              if (!currentChar) {
                console.warn(`Character ${savedUnit.mbti} no longer exists in current version`);
                return;
              }

              // Get current shape points (handles shape changes like Akechi)
              const currentShape = SHAPES[currentChar.shape];
              if (!currentShape) {
                console.warn(`Shape ${currentChar.shape} not found for ${currentChar.name}`);
                return;
              }

              // Recalculate points based on current shape using the helper function
              const rotation = savedUnit.rotation || 0;
              const points = getRotatedPoints(currentChar, rotation, SHAPES);

              // Validate placement is still valid with new shape
              if (canPlace(fixedRecruitGrid, points, savedUnit.coreX, savedUnit.coreY, GRID_SIZE)) {
                // Place on grid
                points.forEach(([dx, dy]) => {
                  const x = savedUnit.coreX + dx;
                  const y = savedUnit.coreY + dy;
                  if (fixedRecruitGrid[y] && fixedRecruitGrid[y][x] !== undefined) {
                    fixedRecruitGrid[y][x] = savedUnit.mbti; // Use correct MBTI
                  }
                });

                // Add to placed units with updated shape
                fixedPlacedUnits.push({
                  ...savedUnit,
                  points,
                  shape: currentChar.shape // Update to current shape
                });
              } else {
                // Placement invalid with new shape - skip this unit
                console.warn(`Cannot place ${currentChar.name} at saved position with new shape ${currentChar.shape}`);
              }
            } catch (unitError) {
              console.error(`Error processing saved unit ${savedUnit?.mbti}:`, unitError);
              // Continue with other units
            }
          });
        }

        if (setPlacedUnits) setPlacedUnits(fixedPlacedUnits);
        if (setRecruitGrid) setRecruitGrid(fixedRecruitGrid);
        if (setProfileHashcode) setProfileHashcode(profile.hashcode);

        // Rebuild availablePool excluding placed units so War Council & Tea House work seamlessly
        if (setAvailablePool) {
          const placedSet = new Set(fixedPlacedUnits.map(u => u.mbti));
          const remaining = PLAYABLE_HERO_KEYS
            .filter(k => !placedSet.has(k))
            .map(k => ({ ...CHARACTERS[k], mbti: k, isLeader: k === profile.mbti }));
          setAvailablePool(remaining);
        }

        // Decide where to go
        if (profile.conquest && profile.conquest.nodes && profile.conquest.nodes.length > 0) {
          if (setPhase) setPhase('conquest_map'); // Go to Conquest Map if campaign active
        } else if (fixedPlacedUnits.length >= 5) {
          if (setPhase) setPhase('conquest_map'); // Or fallback to map
        } else if (profile.mbti) {
          if (setPhase) setPhase('quiz_result'); // Go to result if quiz is done but not deployed
        } else {
          if (setPhase) setPhase('quiz');
        }

      } catch (loadError) {
        console.error('Error loading profile data:', loadError);
        alert(t('errorLoadingProfile', language));
        // Clear potentially corrupted profile
        // clearProfile(); // Optional: maybe don't clear immediately on error?
      }
    } catch (error) {
      console.error('Unexpected error in handleLoadProfile:', error);
      alert(t('failedToLoadProfile', language));
    }
  };

  const handleClearProfile = () => {
    // eslint-disable-next-line no-restricted-globals
    if (confirm(t('clearProfileConfirm', language))) {
      clearProfile();
      if (setProfileHashcode) setProfileHashcode(null);
      if (setPhase) setPhase('quiz');
      if (setUserMBTI) setUserMBTI(null);
      if (setFactorScores) setFactorScores({});
      if (setFactorReturns) setFactorReturns(null);
      if (setQuizAnswers) setQuizAnswers({});
      if (setPlacedUnits) setPlacedUnits([]);
      if (setRecruitGrid) setRecruitGrid(Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null)));
      if (setIsPvPMode) setIsPvPMode(false);
      if (setPvpHashcode) setPvpHashcode('');
      if (setPvpPlayerHashcode) setPvpPlayerHashcode('');

      // Reset Grand Strategy State
      if (setResources) setResources({ gold: 0, koku: 100, teaLeaves: 0, socialCapital: 0 });
      if (setHeroStats) setHeroStats({});
      if (setConquest) setConquest({ nodes: [], captainLevel: 1, stability: 100, gameTime: 0 });
      if (setCastle) setCastle({ grid: [], unlockedSlots: 10, buildings: [] });
      if (setRelations) setRelations({ scores: {}, decayTimer: 0 });
    }
  };

  return {
    handleSaveProfile,
    handleLoadProfile,
    handleClearProfile
  };
};
