package com.bitedash.config;

import com.bitedash.entity.*;
import com.bitedash.repository.FoodItemRepository;
import com.bitedash.repository.OrderRepository;
import com.bitedash.repository.RestaurantRepository;
import com.bitedash.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final FoodItemRepository foodItemRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           RestaurantRepository restaurantRepository,
                           FoodItemRepository foodItemRepository,
                           OrderRepository orderRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.foodItemRepository = foodItemRepository;
        this.orderRepository = orderRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        seedRestaurantsAndFoodItems();
        seedSampleOrders();
    }

    private void seedUsers() {
        if (!userRepository.existsByEmailIgnoreCase("alex@email.com")) {
            User customer1 = new User("Alex Smith", "alex@email.com", passwordEncoder.encode("password123"), Role.CUSTOMER);
            userRepository.save(customer1);
        }

        if (!userRepository.existsByEmailIgnoreCase("priya@email.com")) {
            User customer2 = new User("Priya Sharma", "priya@email.com", passwordEncoder.encode("password123"), Role.CUSTOMER);
            userRepository.save(customer2);
        }

        if (!userRepository.existsByEmailIgnoreCase("admin@foodieexpress.com")) {
            User admin = new User("Admin Manager", "admin@foodieexpress.com", passwordEncoder.encode("admin123"), Role.ADMIN);
            userRepository.save(admin);
        }
    }

    private void seedRestaurantsAndFoodItems() {
        if (restaurantRepository.count() == 0) {
            // 1. Italian Trattoria
            Restaurant r1 = restaurantRepository.save(new Restaurant(
                    "Crust & Craft Trattoria", "Italian · Pizza & Pasta", "Koramangala 4th Block, Bengaluru",
                    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.8"), "20–25 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r1, "Neapolitan Margherita Pizza D.O.P.", "San Marzano D.O.P. tomatoes, fresh buffalo mozzarella, fresh basil, extra virgin olive oil", "Pizza", new BigDecimal("349.00"), "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r1, "Truffle Porcini & Four Cheese Pizza", "White truffle crema, wild porcini mushrooms, Fior di Latte, gorgonzola, aged parmigiano", "Pizza", new BigDecimal("469.00"), "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r1, "Handmade Fettuccine Alfredo al Tartufo", "Fresh egg fettuccine, cultured butter, 24-month aged Parmigiano Reggiano, shaved black truffle", "Pasta & Italian", new BigDecimal("389.00"), "https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r1, "Classic Beef Lasagna Bolognese", "Fresh pasta layered with slow-simmered beef ragù, nutmeg béchamel, and golden mozzarella", "Pasta & Italian", new BigDecimal("439.00"), "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 2. American Smash Burgers & BBQ
            Restaurant r2 = restaurantRepository.save(new Restaurant(
                    "Burger Singh & Co.", "American · Gourmet Smash Burgers", "Indiranagar 100ft Road, Bengaluru",
                    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.7"), "15–20 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r2, "Classic Double Smash Burger", "Double smashed prime patties, melted cheddar, grilled onions, secret relish, potato brioche bun", "Burgers", new BigDecimal("329.00"), "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r2, "Crispy Paneer Royale Burger", "Spiced golden crumbed paneer, chipotle mayo, crunchy iceberg lettuce, pickled jalapeños", "Burgers", new BigDecimal("279.00"), "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r2, "Texas BBQ Smoked Bacon Burger", "Prime patty, thick crispy bacon, smoked oak BBQ glaze, sharp cheddar, onion rings", "Burgers", new BigDecimal("369.00"), "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r2, "Truffle Parmesan Hand-Cut Fries", "Golden russet fries tossed with aromatic white truffle oil and freshly shaved parmesan", "Burgers", new BigDecimal("189.00"), "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 3. Mexican Street Tacos & Birria
            Restaurant r3 = restaurantRepository.save(new Restaurant(
                    "La Taqueria del Sol", "Mexican · Street Tacos & Birria", "Church Street, Bengaluru",
                    "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.9"), "20–25 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r3, "Jalisco Birria Tacos with Consomé Dip", "Three grilled corn tortillas, 12-hr braised shredded beef, Oaxaca cheese, cilantro, rich beef broth dip", "Mexican & Latin", new BigDecimal("349.00"), "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r3, "Tacos al Pastor con Piña", "Spit-roasted achiote pork, charred pineapple slices, diced white onions, fresh cilantro, salsa verde", "Mexican & Latin", new BigDecimal("319.00"), "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r3, "Chicken Enchiladas Suizas", "Rolled corn tortillas with pulled chicken, roasted tomatillo cream sauce, melted Chihuahua cheese", "Mexican & Latin", new BigDecimal("329.00"), "https://images.unsplash.com/photo-1534352956036-cd81e27dd615?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r3, "Guacamole Molcajete & Totopos", "Freshly crushed Hass avocados, lime, serrano chilies, cilantro, served with warm tortilla chips", "Mexican & Latin", new BigDecimal("239.00"), "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 4. Japanese Sushi & Ramen
            Restaurant r4 = restaurantRepository.save(new Restaurant(
                    "Tokyo Sushi & Ramen Social", "Japanese · Nigiri, Sashimi & Ramen", "Lavelle Road, Bengaluru",
                    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.9"), "25–30 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r4, "Salmon & Tuna Nigiri Platter", "Fresh Atlantic salmon, yellowfin tuna, hamachi, ebi nigiri over seasoned Niigata sushi rice", "Sushi & Japanese", new BigDecimal("479.00"), "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r4, "Rich 18-Hour Tonkotsu Chashu Ramen", "Milky pork bone broth, springy ramen noodles, braised rolled chashu belly, nitamago egg, nori", "Sushi & Japanese", new BigDecimal("389.00"), "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r4, "Dragon Eel & Avocado Roll", "Crispy shrimp tempura roll topped with unagi eel, ripe avocado, sweet kabayaki glaze, tobiko", "Sushi & Japanese", new BigDecimal("429.00"), "https://images.unsplash.com/photo-1617093727343-374698b1b08d?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r4, "Crispy Tiger Prawn Tempura Basket", "Black tiger prawns and seasonal Japanese vegetables fried in airy ice-cold tempura batter", "Sushi & Japanese", new BigDecimal("349.00"), "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 5. Korean BBQ & Fried Chicken
            Restaurant r5 = restaurantRepository.save(new Restaurant(
                    "Seoul Garden K-BBQ", "Korean · K-Fried Chicken & Bulgogi", "MG Road, Bengaluru",
                    "https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.8"), "25–30 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r5, "Dakgangjeong Gochujang Fried Chicken", "Double-fried crunchy wings tossed in sweet and fiery gochujang chili glaze with crushed peanuts", "Korean & BBQ", new BigDecimal("349.00"), "https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r5, "Dolsot Bibimbap Sizzling Bowl", "Steamed rice in sizzling stone bowl with seasoned vegetables, bulgogi beef, sunny egg, gochujang", "Korean & BBQ", new BigDecimal("359.00"), "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r5, "Korean Ribeye Bulgogi Sizzle Plate", "Thinly sliced ribeye marinated in sweet soy sauce, Asian pear, garlic, sesame oil, and scallions", "Korean & BBQ", new BigDecimal("399.00"), "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 6. Chinese Dim Sum & Wok
            Restaurant r6 = restaurantRepository.save(new Restaurant(
                    "Dragon Bowl Dynasty", "Chinese · Dim Sum & Cantonese Wok", "Residency Road, Bengaluru",
                    "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.8"), "20–25 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r6, "Shanghai Steamed Xiao Long Bao", "Handmade dumplings bursting with savory seasoned pork and rich piping hot broth, black vinegar", "Chinese & Dim Sum", new BigDecimal("299.00"), "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r6, "Crispy Honey Peking Duck Pancakes", "Roasted crispy duck breast served with thin steamed pancakes, cucumber batons, scallions, hoisin", "Chinese & Dim Sum", new BigDecimal("449.00"), "https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r6, "Sichuan Kung Pao Chicken", "Wok-seared diced chicken, crunchy peanuts, dried red chilies, numbing Sichuan peppercorn sauce", "Chinese & Dim Sum", new BigDecimal("329.00"), "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r6, "Wok Supreme Hakka Noodles", "Hand-pulled wheat noodles tossed on high flame with cabbage, carrots, bell peppers, dark soy", "Chinese & Dim Sum", new BigDecimal("249.00"), "https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 7. Thai & Southeast Asian
            Restaurant r7 = restaurantRepository.save(new Restaurant(
                    "Bangkok Street Spice", "Thai · Pad Thai & Green Curry", "Indiranagar, Bengaluru",
                    "https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.8"), "20–25 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r7, "Bangkok Street Pad Thai with Prawns", "Flat rice noodles, tiger prawns, pressed tofu, bean sprouts, chives, tamarind, crushed peanuts", "Thai & SE Asian", new BigDecimal("329.00"), "https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r7, "Tom Yum Goong Hot & Sour Soup", "Lemongrass galangal seafood broth, king prawns, kaffir lime, straw mushrooms, bird's eye chilies", "Thai & SE Asian", new BigDecimal("299.00"), "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r7, "Royal Thai Green Coconut Curry", "Gaeng Keow Wan with chicken breast, Thai pea aubergines, sweet bamboo shoots, sweet basil", "Thai & SE Asian", new BigDecimal("339.00"), "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r7, "Thai Mango Sticky Rice", "Sweet steamed sticky rice soaked in salted coconut cream with fresh ripe Nam Dok Mai mango", "Desserts & Bakes", new BigDecimal("239.00"), "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 8. Indian & South Asian Biryani
            Restaurant r8 = restaurantRepository.save(new Restaurant(
                    "The Royal Biryani House", "Indian · Hyderabadi Dum Biryani", "HSR Layout Sector 1, Bengaluru",
                    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.9"), "30–35 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r8, "Royal Hyderabadi Mutton Dum Biryani", "Dough-sealed handi basmati rice, succulent baby goat meat, saffron milk, fried onions, salan", "Biryani & Rice", new BigDecimal("379.00"), "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r8, "Old Delhi Butter Chicken (Murgh Makhani)", "Tandoor-charred chicken simmered in velvety smooth tomato cream sauce and churned butter", "Biryani & Rice", new BigDecimal("359.00"), "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r8, "Dal Makhani 24-Hour Simmered", "Black urad lentils and kidney beans slow-simmered overnight with churned butter and cream", "Biryani & Rice", new BigDecimal("269.00"), "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r8, "Mysore Ghee Roast Masala Dosa", "Crisp fermented rice crepe in pure desi ghee, spicy red garlic podi, potato masala filling", "Biryani & Rice", new BigDecimal("189.00"), "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 9. Middle Eastern & Mediterranean
            Restaurant r9 = restaurantRepository.save(new Restaurant(
                    "Al-Basha Shawarma & Grill", "Lebanese · Shawarma & Mezze", "Koramangala, Bengaluru",
                    "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.9"), "15–20 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r9, "Lebanese Chicken Shawarma Saj Wrap", "Spit-roasted chicken wrapped in artisan Saj flatbread with garlic toum, pickled turnips, fries", "Middle Eastern", new BigDecimal("249.00"), "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r9, "Crispy Golden Falafel Mezze Platter", "Fresh chickpea falafel patties, velvety hummus, smoked baba ghanoush, tabbouleh, warm pita", "Middle Eastern", new BigDecimal("289.00"), "https://images.unsplash.com/photo-1541518763669-27fef04b14ea?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r9, "Charcoal Lamb Shish & Adana Kebab", "Minced spiced lamb skewers grilled over glowing charcoal, spiced lavash, sumac onions, grilled chili", "Middle Eastern", new BigDecimal("389.00"), "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r9, "Antep Pistachio Baklava Selection", "Crispy phyllo pastry layers brushed with clarified butter, Antep pistachios, orange blossom syrup", "Desserts & Bakes", new BigDecimal("269.00"), "https://images.unsplash.com/photo-1551106652-a5bcf4b29ab6?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 10. French Bistro
            Restaurant r10 = restaurantRepository.save(new Restaurant(
                    "Le Parisien Bistro", "French · Boeuf Bourguignon & Confit", "Richmond Town, Bengaluru",
                    "https://images.unsplash.com/photo-1502998070258-dc1338445ac2?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.9"), "30–35 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r10, "Boeuf Bourguignon in Pinot Noir", "Tender beef braised in red Burgundy Pinot Noir, caramelized pearl onions, smoked lardons, mushrooms", "French & Bistro", new BigDecimal("449.00"), "https://images.unsplash.com/photo-1502998070258-dc1338445ac2?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r10, "French Onion Soup Gratinee", "Caramelized onion broth, crusty toasted baguette crouton, bubbling melted Gruyère cheese", "French & Bistro", new BigDecimal("269.00"), "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r10, "Artisanal Pure Butter Croissant", "Golden flaky laminated pastry with hundreds of airy layers, baked fresh with Normandy butter", "French & Bistro", new BigDecimal("149.00"), "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r10, "Parisian Vanilla Bean Crème Brûlée", "Rich baked custard with Madagascar bourbon vanilla beans and a crisp caramelized sugar crust", "Desserts & Bakes", new BigDecimal("239.00"), "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 11. Healthy Superfoods & Poke
            Restaurant r11 = restaurantRepository.save(new Restaurant(
                    "Green Theory Superfoods", "Healthy · Organic Acai & Quinoa Bowls", "Residency Road, Bengaluru",
                    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.9"), "15–20 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r11, "Hawaiian Sashimi Ahi Tuna Poke Bowl", "Sashimi-grade tuna cubes, sesame tamari, edamame, seaweed wakame, sliced avocado, sushi rice", "Healthy & Bowls", new BigDecimal("389.00"), "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r11, "Amazonian Organic Acai Power Bowl", "Frozen acai berry puree, banana, organic almond granola, chia seeds, fresh blueberries, peanut butter", "Healthy & Bowls", new BigDecimal("329.00"), "https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r11, "Mediterranean Organic Quinoa Bowl", "Tri-color quinoa, roasted spiced chickpeas, kalamata olives, cherry tomatoes, cucumbers, tahini", "Healthy & Bowls", new BigDecimal("299.00"), "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r11, "Artisanal Sourdough Avocado Toast", "Country sourdough, crushed avocado, soft-poached egg, Danish feta crumble, everything bagel seeds", "Healthy & Bowls", new BigDecimal("249.00"), "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=400&q=80", true)
            ));

            // 12. African Specialties
            Restaurant r12 = restaurantRepository.save(new Restaurant(
                    "Mama Africa Kitchen", "African · Smokey Party Jollof & Suya", "Church Street, Bengaluru",
                    "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&h=380&q=80",
                    new BigDecimal("4.8"), "25–30 min", true
            ));
            foodItemRepository.saveAll(List.of(
                    new FoodItem(r12, "West African Smokey Party Jollof Rice", "Long-grain rice slow-cooked in fire-roasted bell pepper and habanero base, fried plantains, grilled chicken", "African Dishes", new BigDecimal("329.00"), "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r12, "Fiery Nigerian Beef Suya Skewers", "Tender flank steak crusted with spicy ground kuli-kuli peanut yaji spice, flame-grilled with onions", "African Dishes", new BigDecimal("299.00"), "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80", true),
                    new FoodItem(r12, "Ethiopian Injera with Doro Wat Chicken", "Fermented teff sourdough Injera served with slow-cooked berbere spiced chicken drumstick and lentils", "African Dishes", new BigDecimal("349.00"), "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=400&q=80", true)
            ));
        }
    }

    private void seedSampleOrders() {
        if (orderRepository.count() == 0) {
            userRepository.findByEmailIgnoreCase("alex@email.com").ifPresent(alex -> {
                List<FoodItem> pizzas = foodItemRepository.findByCategory("Pizza");
                if (!pizzas.isEmpty()) {
                    FoodItem pizza1 = pizzas.get(0);
                    Order o1 = new Order(alex, "Flat 402, Green Glen Layout, Bellandur, Bengaluru", pizza1.getPrice().multiply(BigDecimal.valueOf(2)));
                    o1.setStatus(OrderStatus.DELIVERED);
                    o1.addItem(new OrderItem(o1, pizza1, 2));
                    orderRepository.save(o1);
                }
            });

            userRepository.findByEmailIgnoreCase("priya@email.com").ifPresent(priya -> {
                List<FoodItem> salads = foodItemRepository.findByCategory("Healthy");
                if (!salads.isEmpty()) {
                    FoodItem salad1 = salads.get(0);
                    Order o2 = new Order(priya, "Villa 12, Palm Meadows, Whitefield, Bengaluru", salad1.getPrice());
                    o2.setStatus(OrderStatus.CONFIRMED);
                    o2.addItem(new OrderItem(o2, salad1, 1));
                    orderRepository.save(o2);
                }
            });
        }
    }
}
