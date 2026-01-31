
package com.example.gstapp.repository.inventory;

import com.example.gstapp.model.inventory.Category;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.authentication.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long> {

    List<Item> findByUser(User user);

    Optional<Item> findByIdAndUser(Long id, User user);

    List<Item> findByNameContainingAndUser(String name, User user);

    // Query by category name via property path
    List<Item> findByCategory_NameIgnoreCaseAndUser(String categoryName, User user);

    Optional<Item> findByCodeAndUser(String code, User user);

    boolean existsByCodeAndUser(String code, User user);

    long countByUser(User user);

    List<Item> findByNameAndUser(String name, User user);


    List<Item> findByUserId(Long userId);

    List<Item> findByUserIdAndNameContainingIgnoreCase(Long userId, String name);

    Optional<Item> findByCodeAndUserId(String code, Long userId);

    boolean existsByCategoryId(Long id);

    List<Item> findAllByCategory(Category category);
}
