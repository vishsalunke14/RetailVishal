package com.example.gstapp.repository.inventory;

import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.inventory.Inventory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    // Find all inventory for a merchant
    List<Inventory> findByUser(User user);

    // Find inventory by itemId and user
    Optional<Inventory> findByItemIdAndUser(Long itemId, User user);

    // Find inventory by itemId and userId
    Optional<Inventory> findByItemIdAndUser_Id(Long itemId, Long userId);

    // Find low stock items by user
    List<Inventory> findByUserAndCurrentStockLessThanEqual(User user, Integer stockThreshold);

    // Or, if you want to use userId:
    List<Inventory> findByUser_IdAndCurrentStockLessThanEqual(Long userId, Integer stockThreshold);
}