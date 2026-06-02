package mth.services;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import mth.models.Menus;
import mth.repository.MenusRepository;

@Service
public class MenusService {

    @Autowired
    MenusRepository MR;

    public Object getMenus() {
        Map<String, Object> response = new HashMap<>();
        try {
            List<Menus> menuList = MR.findAllMenus();
            response.put("code", 200);
            response.put("menus", menuList);
        } catch (Exception e) {
            response.put("code", 500);
            response.put("message", e.getMessage());
        }
        return response;
    }

    public Object addMenu(Map<String, Object> data) {
        Map<String, Object> response = new HashMap<>();
        try {
            String menuName = data.get("menu") == null ? "" : data.get("menu").toString().trim();
            String icon = data.get("icon") == null ? "" : data.get("icon").toString().trim();

            if (menuName.isEmpty() || icon.isEmpty()) {
                response.put("code", 400);
                response.put("message", "Menu name and logo name are required");
                return response;
            }

            Object existingMid = MR.findMidByMenuName(menuName);
            if (existingMid != null) {
                response.put("code", 409);
                response.put("message", "Menu already exists");
                return response;
            }

            Long nextMid = MR.findMaxMid() + 1;
            Menus menu = new Menus();
            menu.setMid(nextMid);
            menu.setMenu(menuName);
            menu.setIcon(icon);
            MR.save(menu);

            response.put("code", 200);
            response.put("message", "Menu added successfully");
            response.put("menu", menu);
        } catch (Exception e) {
            response.put("code", 500);
            response.put("message", e.getMessage());
        }
        return response;
    }
}
