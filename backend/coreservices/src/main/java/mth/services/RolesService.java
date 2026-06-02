package mth.services;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import mth.models.Rolesmapping;
import mth.repository.MenusRepository;
import mth.models.Roles;
import mth.repository.RolesRepository;
import mth.repository.RolesmappingRepository;

@Service
public class RolesService {

    @Autowired
    RolesRepository RR;

    @Autowired
    MenusRepository MR;

    @Autowired
    RolesmappingRepository RMR;

    public Object getRoles() {
        Map<String, Object> response = new HashMap<>();
        try {
            List<Roles> roleList = RR.findAllRoles();
            response.put("code", 200);
            response.put("roles", roleList);
        } catch (Exception e) {
            response.put("code", 500);
            response.put("message", e.getMessage());
        }
        return response;
    }

    public Object addRole(Map<String, Object> data) {
        Map<String, Object> response = new HashMap<>();
        try {
            String roleName = data.get("rolename") == null ? "" : data.get("rolename").toString().trim();
            if (roleName.isEmpty()) {
                response.put("code", 400);
                response.put("message", "Role name is required");
                return response;
            }

            Object existingRoleId = RR.findRoleIdByName(roleName);
            if (existingRoleId != null) {
                response.put("code", 409);
                response.put("message", "Role already exists");
                return response;
            }

            Long nextRoleId = RR.findMaxRoleId() + 1;
            Roles role = new Roles();
            role.setRole(nextRoleId);
            role.setRolename(roleName);
            RR.save(role);

            response.put("code", 200);
            response.put("message", "Role added successfully");
            response.put("role", role);
        } catch (Exception e) {
            response.put("code", 500);
            response.put("message", e.getMessage());
        }
        return response;
    }

    public Object mapRoleMenus(Map<String, Object> data) {
        Map<String, Object> response = new HashMap<>();
        try {
            String roleName = data.get("rolename") == null ? "" : data.get("rolename").toString().trim();
            Object menuObj = data.get("menus");

            if (roleName.isEmpty() || !(menuObj instanceof List<?> menuListRaw) || menuListRaw.isEmpty()) {
                response.put("code", 400);
                response.put("message", "Role and menu list are required");
                return response;
            }

            Object roleIdObj = RR.findRoleIdByName(roleName);
            if (roleIdObj == null) {
                response.put("code", 404);
                response.put("message", "Role not found");
                return response;
            }

            Long roleId = Long.valueOf(roleIdObj.toString());
            RMR.deleteByRole(roleId);

            int mappedCount = 0;
            for (Object menuValue : menuListRaw) {
                String menuName = menuValue == null ? "" : menuValue.toString().trim();
                if (menuName.isEmpty()) {
                    continue;
                }

                Object midObj = MR.findMidByMenuName(menuName);
                if (midObj == null) {
                    continue;
                }

                Rolesmapping mapping = new Rolesmapping();
                mapping.setRole(roleId);
                mapping.setMid(Long.valueOf(midObj.toString()));
                RMR.save(mapping);
                mappedCount++;
            }

            response.put("code", 200);
            response.put("message", "Role mapping updated successfully");
            response.put("mappedCount", mappedCount);
        } catch (Exception e) {
            response.put("code", 500);
            response.put("message", e.getMessage());
        }
        return response;
    }
}

//2500090288-P.Narendra