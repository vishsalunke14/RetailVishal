package com.example.gstapp.repository.Kyc;

import com.example.gstapp.model.Kyc.kyc;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface KycRepository extends JpaRepository<kyc, Long> {

    // Find by User ID (through the User relationship)
    @Query("SELECT k FROM kyc k WHERE k.user.id = :userId")
    Optional<kyc> findByUserId(@Param("userId") Long userId);

    // Find by Aadhaar number
    Optional<kyc> findByAadhaarNumber(String aadhaarNumber);

    // Check if Aadhaar exists
    boolean existsByAadhaarNumber(String aadhaarNumber);

    // Additional: Check if Aadhaar exists for a different user
    @Query("SELECT CASE WHEN COUNT(k) > 0 THEN true ELSE false END " +
            "FROM kyc k WHERE k.aadhaarNumber = :aadhaarNumber AND k.user.id != :userId")
    boolean existsByAadhaarNumberAndUserIdNot(@Param("aadhaarNumber") String aadhaarNumber,
                                              @Param("userId") Long userId);
}
//package com.example.gstapp.repository.Kyc;
//
//import com.example.gstapp.model.Kyc.kyc;
//import org.springframework.data.jpa.repository.JpaRepository;
//import org.springframework.data.jpa.repository.Query;
//import org.springframework.data.repository.query.Param;
//import org.springframework.stereotype.Repository;
//
//import java.util.Optional;
//
//@Repository
//public interface KycRepository extends JpaRepository<kyc,Long>{
//    Optional<kyc> findByUserId(Long userId);
//
//    boolean existsByAadhaarNumber(String aadhaarNumber);
////    @Query("SELECT k FROM kyc k WHERE k.user.id = :userId")
////    Optional<kyc> findByUserId(@Param("userId") Long userId);
//}
