#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "CattierRaidSubsystem.generated.h"
UCLASS()
class CATBLASTERII_API UCattierRaidSubsystem : public UGameInstanceSubsystem {
GENERATED_BODY()
public:
UFUNCTION(BlueprintCallable, Category="Cattier") int32 StartLives() const;
UFUNCTION(BlueprintCallable, Category="Cattier") int32 MasteryStars(int32 Score, int32 Wave, int32 Lives, int32 Victory) const;
UFUNCTION(BlueprintCallable, Category="Cattier") int32 OptionDamageMultX100(int32 OptionLevel) const;
};
