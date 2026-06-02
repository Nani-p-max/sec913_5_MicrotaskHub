package mth.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import mth.services.RolesService;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/roleservice")
public class RolesController {

    @Autowired
    RolesService RS;

    @GetMapping("/roles")
    public Object getRoles() {
        return RS.getRoles();
    }

    @PostMapping("/addrole")
    public Object addRole(@RequestBody Map<String, Object> data) {
        return RS.addRole(data);
    }

    @PostMapping("/maprolemenus")
    public Object mapRoleMenus(@RequestBody Map<String, Object> data) {
        return RS.mapRoleMenus(data);
    }
}
