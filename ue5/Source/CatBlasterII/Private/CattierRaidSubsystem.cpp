#include "CattierRaidSubsystem.h"
#include "CattierKernel.h"
int32 UCattierRaidSubsystem::StartLives() const { return (int32)cattier_start_lives(); }
int32 UCattierRaidSubsystem::MasteryStars(int32 Score, int32 Wave, int32 Lives, int32 Victory) const {
return (int32)cattier_mastery_stars((unsigned)FMath::Max(0,Score),(unsigned)FMath::Max(0,Wave),(unsigned)FMath::Max(0,Lives),(unsigned)FMath::Max(0,Victory)); }
int32 UCattierRaidSubsystem::OptionDamageMultX100(int32 OptionLevel) const {
return (int32)cattier_option_damage_mult_x100((unsigned)FMath::Max(0,OptionLevel)); }
