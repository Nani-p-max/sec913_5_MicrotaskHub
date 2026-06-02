package mth.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import mth.services.MenusService;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/menuservice")
public class MenusController {

    @Autowired
    MenusService MS;

    @GetMapping("/menus")
    public Object getMenus() {
        return MS.getMenus();
    }

    @PostMapping("/addmenu")
    public Object addMenu(@RequestBody Map<String, Object> data) {
        return MS.addMenu(data);
    }
}
