package com.example.gstapp.repository.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

import java.util.Optional;
import com.example.gstapp.model.inventory.Category;
import com.example.gstapp.model.authentication.User;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
  
    List<Category> findByNameContainingIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
    Optional<Category> findByNameIgnoreCase(String name);

    List<Category> findByUser(User user);
    List<Category> findByUserAndNameContainingIgnoreCase(User user, String name);
    boolean existsByUserAndNameIgnoreCase(User user, String name);
    Optional<Category> findByUserAndNameIgnoreCase(User user, String name);

}
