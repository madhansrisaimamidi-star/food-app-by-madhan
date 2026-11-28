package com.bitedash.repository;

import com.bitedash.entity.FoodItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FoodItemRepository extends JpaRepository<FoodItem, Long> {
    List<FoodItem> findByRestaurantIdAndAvailableTrue(Long restaurantId);
    List<FoodItem> findByCategory(String category);
}
