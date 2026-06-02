package mth.services;

import mth.models.Task;
import mth.models.AssignRequest;
import mth.repository.TaskRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TaskServices {

    @Autowired
    private TaskRepository taskRepository;

    public Task addTask(Task task) {
        if(task.getStatus() == null || task.getStatus().isBlank())
            task.setStatus("Pending");
        return taskRepository.save(task);
    }

    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    public void deleteTask(Long id) {
        taskRepository.deleteById(id);
    }

    public Task assignTask(AssignRequest req) {
        String mappedDate = (req.getAssignedDate() != null && !req.getAssignedDate().isBlank())
                ? req.getAssignedDate()
                : req.getDate();

        return taskRepository.findById(req.getTaskId()).map(t -> {
            t.setEmail(req.getEmail());
            t.setAssignedDate(mappedDate);
            t.setHours(req.getHours() != null ? req.getHours() : 0);
            t.setMinutes(req.getMinutes() != null ? req.getMinutes() : 0);
            t.setStatus("Assigned");

            if((t.getAssignedBy() == null || t.getAssignedBy().isBlank()) && t.getAddedBy() != null)
                t.setAssignedBy(t.getAddedBy());

            return taskRepository.save(t);
        }).orElse(null);
    }

    public Task updateTaskStatus(Long taskId, String status) {
        return taskRepository.findById(taskId).map(t -> {
            t.setStatus(status);
            return taskRepository.save(t);
        }).orElse(null);
    }
}