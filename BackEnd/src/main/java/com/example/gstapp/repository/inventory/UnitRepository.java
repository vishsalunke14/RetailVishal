package com.example.gstapp.repository.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.example.gstapp.model.inventory.Unit;
import java.util.Optional;
import java.util.List;

@Repository
public interface UnitRepository extends JpaRepository<Unit, Long> {

    //  Find unit by both unit name and short name (used for validation)
    Optional<Unit> findByUnitNameAndShortName(String unitName, String shortName);

    //  Find all units that match a given unit name
    List<Unit> findByUnitNameIgnoreCase(String unitName);

    //  Find all units that match a given short name
    List<Unit> findByShortNameIgnoreCase(String shortName);

    //  Check if a unit already exists by name pair (used for validation)
    boolean existsByUnitNameAndShortName(String unitName, String shortName);
}
