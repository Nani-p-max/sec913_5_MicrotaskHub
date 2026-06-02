package mth.controller;

import mth.models.Task;
import mth.services.TaskServices;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import mth.models.AssignRequest;

@RestController
@RequestMapping("/api/tasks")
@CrossOrigin(origins = "*")
public class TaskController {

    @Autowired
    private TaskServices taskServices;

    @PostMapping("/add")
    public Task addTask(@RequestBody Task task) {
        return taskServices.addTask(task);
    }

    @GetMapping("/list")
    public List<Task> getAllTasks() {
        return taskServices.getAllTasks();
    }

    @DeleteMapping("/delete/{id}")
    public void deleteTask(@PathVariable Long id) {
        taskServices.deleteTask(id);
    }

    @PostMapping("/assign")
    public Task assignTask(@RequestBody AssignRequest req){
        if(req == null || req.getTaskId() == null || req.getEmail() == null)
            return null;
        if((req.getAssignedDate() == null || req.getAssignedDate().isBlank()) &&
           (req.getDate() == null || req.getDate().isBlank()))
            return null;
        return taskServices.assignTask(req);
    }

    @PutMapping("/status/{taskId}")
    public Task updateTaskStatus(@PathVariable Long taskId, @RequestBody Task task){
        return taskServices.updateTaskStatus(taskId, task.getStatus());
    }
}