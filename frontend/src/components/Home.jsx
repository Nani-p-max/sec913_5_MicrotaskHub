import React, { useEffect, useState } from 'react';
import './Home.css';
import { apibaseurl, callApi, imgurl } from '../lib';
import ProgressBar from './ProgressBar';

const Home = () => {
    const [fullname, setFullname] = useState("");
    const [isProgress, setIsProgress] = useState(() => Boolean(localStorage.getItem("token")));
    const [token] = useState(() => localStorage.getItem("token") || "");
    const [menuList, setMenuList] = useState([]);
    const [activeMenu, setActiveMenu] = useState(null);

    const [roleInput, setRoleInput] = useState("");
    const [menuInput, setMenuInput] = useState("");
    const [menuLogoInput, setMenuLogoInput] = useState("");
    const [availableRoles, setAvailableRoles] = useState([]);
    const [availableMenus, setAvailableMenus] = useState([]);
    const [selectedRole, setSelectedRole] = useState("");
    const [selectedMenus, setSelectedMenus] = useState([]);
    const [rolesDetails, setRolesDetails] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [taskInput, setTaskInput] = useState("");
    const [taskDescInput, setTaskDescInput] = useState("");
    const [mapTaskIdInput, setMapTaskIdInput] = useState("");
    const [mapUserEmailInput, setMapUserEmailInput] = useState("");
    const [mapAssignedDateInput, setMapAssignedDateInput] = useState("");
    const [mapHoursInput, setMapHoursInput] = useState("");
    const [mapMinutesInput, setMapMinutesInput] = useState("");
    const [users, setUsers] = useState([]);
    const [currentUserEmail, setCurrentUserEmail] = useState("");
    const [currentUserRole, setCurrentUserRole] = useState("");

    function normalizeRoleNames(sourceRoles = []){
        return [...new Set(
            sourceRoles
                .map((role) => {
                    if(typeof role === "string")
                        return role.trim();
                    if(role && typeof role === "object")
                        return (role.rolename || role.roleName || role.name || role.role || "").toString().trim();
                    return "";
                })
                .filter(Boolean)
        )];
    }

    function normalizeMenuNames(sourceMenus = []){
        return [...new Set(
            sourceMenus
                .map((menuObj) => {
                    if(typeof menuObj === "string")
                        return menuObj.trim();
                    if(menuObj && typeof menuObj === "object")
                        return (menuObj.menu || menuObj.name || "").toString().trim();
                    return "";
                })
                .filter(Boolean)
        )];
    }

    function decodeTokenClaims(jwtToken){
        if(!jwtToken || typeof jwtToken !== "string")
            return {};

        const parts = jwtToken.split(".");
        if(parts.length < 2)
            return {};

        try{
            const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
            const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
            return JSON.parse(atob(padded));
        }
        catch{
            return {};
        }
    }

    function extractTaskListPayload(payload){
        if(Array.isArray(payload))
            return payload;

        if(!payload || typeof payload !== "object")
            return [];

        if(
            payload.id !== undefined ||
            payload.task !== undefined ||
            payload.title !== undefined ||
            payload.taskName !== undefined ||
            payload.taskname !== undefined
        ){
            return [payload];
        }

        const candidateLists = [
            payload.tasks,
            payload.taskList,
            payload.tasklist,
            payload.list,
            payload.data,
            payload.result,
            payload.response,
            payload.records
        ];

        for(const candidate of candidateLists){
            const extracted = extractTaskListPayload(candidate);
            if(extracted.length > 0)
                return extracted;
        }

        return [];
    }

    function getTaskName(taskItem){
        return (
            taskItem.task ||
            taskItem.title ||
            taskItem.taskName ||
            taskItem.taskname ||
            taskItem.name ||
            taskItem.subject ||
            "N/A"
        );
    }

    function getTaskDescription(taskItem){
        return (
            taskItem.description ||
            taskItem.desc ||
            taskItem.taskDescription ||
            taskItem.taskdescription ||
            taskItem.details ||
            taskItem.note ||
            taskItem.taskDesc ||
            "N/A"
        );
    }

    function getMenuRefreshTargets(menuValue){
        const menuName = (menuValue?.menu || menuValue || "").toString().toLowerCase();

        return {
            loadRoles: menuName.includes("role"),
            loadTasks: menuName.includes("task"),
            loadUsers: menuName.includes("user")
        };
    }

    async function fetchUsersFromDatabase(jwtToken){
        try{
            const res = await fetch(apibaseurl + "/authservice/users", {
                method: "GET",
                headers: { Token: jwtToken }
            });
            if(!res.ok) {
                console.warn("Users endpoint returned " + res.status);
                return;
            }
            const data = await res.json();
            setUsers(data || []);
        } catch(error) {
            console.error("Unable to fetch users, the endpoint might not be available or CORS is blocking the request.", error);
            // Fallback gracefully so the UI doesn't break
        }
    }

    async function fetchTasksFromDatabase(jwtToken){
        const taskEndpoints = [
            "/api/tasks/list",
            "/api/task/list",
            "/api/tasks",
            "/taskservice/list",
            "/taskservice/tasks"
        ];
        const headerVariants = [
            { Token: jwtToken },
            { token: jwtToken },
            { Authorization: `Bearer ${jwtToken}` }
        ];

        try{
            for(const endpoint of taskEndpoints){
                for(const headers of headerVariants){
                    try{
                        const res = await fetch(apibaseurl + endpoint, {
                            method: "GET",
                            headers
                        });

                        if(!res.ok)
                            continue;

                        const data = await res.json();
                        const normalizedTasks = extractTaskListPayload(data);
                        if(normalizedTasks.length === 0)
                            continue;

                        setTasks((prevTasks) => {
                            const prevById = new Map(prevTasks.map((taskItem) => [String(taskItem.id), taskItem]));

                            return normalizedTasks.map((taskItem) => {
                                const previous = prevById.get(String(taskItem.id));
                                if(!previous)
                                    return taskItem;

                                const currentAssignedDate =
                                    taskItem.assignedDate || taskItem.assigneddate || taskItem.assignDate ||
                                    taskItem.mappingDate || taskItem.mappedDate || taskItem.date ||
                                    taskItem.assigned_on || taskItem.assignedOn || taskItem.assigned_at || taskItem.assignedAt;

                                return {
                                    ...taskItem,
                                    // Preserve mapped fields from previous UI state when backend doesn't return them.
                                    assignedDate: currentAssignedDate || previous.assignedDate || previous.date || "",
                                    date: taskItem.date || previous.date || previous.assignedDate || "",
                                    email: taskItem.assignedTo || taskItem.assignedemail || taskItem.assignto || taskItem.email || previous.email || previous.assignedTo || "",
                                    assignedTo: taskItem.assignedTo || taskItem.assignedemail || taskItem.assignto || previous.assignedTo || previous.email || "",
                                    hours: taskItem.hours ?? previous.hours,
                                    minutes: taskItem.minutes ?? previous.minutes
                                };
                            });
                        });
                        return;
                    } catch{
                        // Try the next endpoint/header combination.
                    }
                }
            }
        } catch(error) {
            console.error("Unable to fetch tasks", error);
        }
    }

    function handleMenuSelect(menuItem){
        setActiveMenu(menuItem);
        const refreshTargets = getMenuRefreshTargets(menuItem);
        if(refreshTargets.loadRoles){
            fetchRolesFromDatabase(token);
            fetchMenusFromDatabase(token);
        }
        if(refreshTargets.loadTasks){
            fetchTasksFromDatabase(token);
            fetchUsersFromDatabase(token);
        }
        if(refreshTargets.loadUsers){
            fetchUsersFromDatabase(token);
        }
    }

    function applyRolesToState(payload){
        const payloadRoles = payload?.rolelist || payload?.roleList || payload?.roles || [];
        const normalizedRoles = normalizeRoleNames(payloadRoles);
        if(normalizedRoles.length > 0){
            setAvailableRoles(normalizedRoles);
            if(!selectedRole)
                setSelectedRole(normalizedRoles[0]);
            return true;
        }
        return false;
    }

    async function fetchRolesFromDatabase(jwtToken){
        const roleEndpoints = [
            "/roleservice/roles"
        ];

        for(const endpoint of roleEndpoints){
            try{
                const res = await fetch(apibaseurl + endpoint, {
                    method: "GET",
                    headers: { Token: jwtToken }
                });

                if(!res.ok)
                    continue;

                const data = await res.json();
                if(Array.isArray(data)){
                    setRolesDetails(data);
                    const normalizedRoles = normalizeRoleNames(data);
                    if(normalizedRoles.length > 0){
                        setAvailableRoles(normalizedRoles);
                        if(!selectedRole)
                            setSelectedRole(normalizedRoles[0]);
                        return;
                    }
                } else if(data && data.roles && Array.isArray(data.roles)) {
                    setRolesDetails(data.roles);
                    const normalizedRoles = normalizeRoleNames(data.roles);
                    if(normalizedRoles.length > 0){
                        setAvailableRoles(normalizedRoles);
                        if(!selectedRole)
                            setSelectedRole(normalizedRoles[0]);
                        return;
                    }
                }

                if(applyRolesToState(data))
                    return;
            }
            catch{
                // Ignore endpoint-level failures and continue trying next endpoint.
            }
        }
    }

    async function fetchMenusFromDatabase(jwtToken){
        try{
            const res = await fetch(apibaseurl + "/menuservice/menus", {
                method: "GET",
                headers: { Token: jwtToken }
            });

            if(!res.ok)
                return;

            const data = await res.json();
            const menus = normalizeMenuNames(data?.menus || data?.menulist || data || []);
            if(menus.length > 0)
                setAvailableMenus(menus);
        }
        catch{
            // Ignore menu fetch failures and keep current UI state.
        }
    }

    function loadUinfo(res){
        setIsProgress(false);
        if(res.code != 200)
            return;
        setFullname(res.fullname);
        const tokenClaims = decodeTokenClaims(token);
        setCurrentUserEmail(res.email || res.username || tokenClaims.username || tokenClaims.email || "");
        setCurrentUserRole(res.role || res.rolename || res.roleName || res.userRole || res.userrole || tokenClaims.role || "");
        const menus = res.menulist || [];
        setMenuList(menus);
        if(menus.length > 0)
            handleMenuSelect(menus[0]);
        applyRolesToState(res);
    }

    function logout(){
        localStorage.clear();
        window.location.replace("/");
    }

    function extractRoleLabel(roleValue){
        if(roleValue === null || roleValue === undefined)
            return "";

        if(typeof roleValue === "string" || typeof roleValue === "number")
            return roleValue.toString().trim();

        if(typeof roleValue === "object"){
            return (
                roleValue.rolename ||
                roleValue.roleName ||
                roleValue.name ||
                roleValue.userRole ||
                roleValue.role ||
                roleValue.id ||
                ""
            ).toString().trim();
        }

        return "";
    }

    useEffect(()=>{
        if(!token)
            logout();
        else{
            callApi("GET", apibaseurl + "/authservice/uinfo", null, null, loadUinfo, token);
            fetchRolesFromDatabase(token);
            fetchMenusFromDatabase(token);
        }
        // Intentionally only depend on `token` to avoid re-running on every render
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    async function handleAddRole(){
        const nextRole = roleInput.trim();
        if(!nextRole)
            return;
        try{
            const res = await fetch(apibaseurl + "/roleservice/addrole", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Token: token } : {})
                },
                body: JSON.stringify({ rolename: nextRole })
            });
            const data = await res.json();
            if(data.code !== 200){
                alert(data.message || "Unable to add role");
                return;
            }
            setRoleInput("");
            await fetchRolesFromDatabase(token);
        }
        catch(error){
            alert(error.message || "Unable to add role");
        }
    }

    async function handleAddMenu(){
        const nextMenu = menuInput.trim();
        const nextLogo = menuLogoInput.trim();
        if(!nextMenu || !nextLogo){
            alert("Enter menu name and logo name.");
            return;
        }

        try{
            const res = await fetch(apibaseurl + "/menuservice/addmenu", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Token: token } : {})
                },
                body: JSON.stringify({ menu: nextMenu, icon: nextLogo })
            });

            const data = await res.json();
            if(data.code !== 200){
                alert(data.message || "Unable to add menu");
                return;
            }

            setMenuInput("");
            setMenuLogoInput("");
            await fetchMenusFromDatabase(token);
        }
        catch(error){
            alert(error.message || "Unable to add menu");
        }
    }

    function toggleMappedMenu(menuName){
        setSelectedMenus(prev =>
            prev.includes(menuName)
                ? prev.filter(m => m !== menuName)
                : [...prev, menuName]
        );
    }

    async function handleMapRoleMenus(){
        if(!selectedRole || selectedMenus.length === 0){
            alert("Select role and at least one menu.");
            return;
        }

        try{
            const res = await fetch(apibaseurl + "/roleservice/maprolemenus", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Token: token } : {})
                },
                body: JSON.stringify({ rolename: selectedRole, menus: selectedMenus })
            });

            const data = await res.json();
            if(data.code !== 200){
                alert(data.message || "Unable to update role mapping");
                return;
            }
            alert(data.message || "Role mapping updated successfully");
        }
        catch(error){
            alert(error.message || "Unable to update role mapping");
        }
    }

    const activeMenuName = activeMenu?.menu || "";
    const isRoleMenuActive = activeMenuName.toLowerCase().includes("role");
    const isTaskMenuActive = activeMenuName.toLowerCase().includes("task");
    const isMyTaskMenuActive = isTaskMenuActive && (
        activeMenuName.toLowerCase().includes("my task") ||
        activeMenuName.toLowerCase().includes("mytask") ||
        activeMenuName.toLowerCase().includes("assigned task")
    );
    const isUserMenuActive = activeMenuName.toLowerCase().includes("user");

    async function handleAddTask(){
        const nextTask = taskInput.trim();
        const nextDesc = taskDescInput.trim();
        if(!nextTask){
            alert("Enter task name.");
            return;
        }

        try{
            const res = await fetch(apibaseurl + "/api/tasks/add", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Token: token } : {})
                },
                body: JSON.stringify({
                    task: nextTask,
                    description: nextDesc,
                    addedBy: fullname || currentUserEmail || "",
                    addedByEmail: currentUserEmail || ""
                })
            });

            if(!res.ok){
                alert("Unable to add task");
                return;
            }

            setTaskInput("");
            setTaskDescInput("");
            await fetchTasksFromDatabase(token);
        } catch(error) {
            alert(error.message || "Unable to add task");
        }
    }

        async function handleMapTaskToUser(){
            const selectedTaskId = mapTaskIdInput;
            const selectedEmail = mapUserEmailInput;
            const selectedAssignedDate = mapAssignedDateInput;
            const selectedHours = mapHoursInput;
            const selectedMinutes = mapMinutesInput;
            if(!selectedTaskId){
                alert("Select a task to map.");
                return;
            }
            if(!selectedEmail){
                alert("Select a user to map the task to.");
                return;
            }
            if(!selectedAssignedDate){
                alert("Select assigned date.");
                return;
            }

            const hourValue = Number.parseInt(selectedHours || "0", 10);
            const minuteValue = Number.parseInt(selectedMinutes || "0", 10);
            if(Number.isNaN(hourValue) || hourValue < 0){
                alert("Enter valid hours.");
                return;
            }
            if(Number.isNaN(minuteValue) || minuteValue < 0 || minuteValue > 59){
                alert("Enter valid minutes between 0 and 59.");
                return;
            }

            try{
                const res = await fetch(apibaseurl + "/api/tasks/assign", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Token: token } : {})
                    },
                    body: JSON.stringify({
                        taskId: selectedTaskId,
                        email: selectedEmail,
                        assignedDate: selectedAssignedDate,
                        date: selectedAssignedDate,
                        hours: hourValue,
                        minutes: minuteValue
                    })
                });

                if(!res.ok){
                    alert("Unable to map task to user");
                    return;
                }

                setMapTaskIdInput("");
                setMapUserEmailInput("");
                setMapAssignedDateInput("");
                setMapHoursInput("");
                setMapMinutesInput("");

                // Keep UI updated even when list API omits assigned-date columns.
                setTasks((prevTasks) =>
                    prevTasks.map((taskItem) =>
                        String(taskItem.id) === String(selectedTaskId)
                            ? {
                                ...taskItem,
                                email: selectedEmail,
                                assignedTo: selectedEmail,
                                assignedEmail: selectedEmail,
                                assignedDate: selectedAssignedDate,
                                date: selectedAssignedDate,
                                hours: hourValue,
                                minutes: minuteValue,
                                status: "Pending"
                            }
                            : taskItem
                    )
                );

                await fetchTasksFromDatabase(token);
            } catch(error){
                alert(error.message || "Unable to map task to user");
            }
        }


    function getAssignedEmail(taskItem){
        // Prefer explicit assignee fields to avoid confusing the assigner (addedBy/assignedBy)
        return (
            taskItem.assignedTo ||
            taskItem.assignedEmail ||
            taskItem.assignedemail ||
            taskItem.assignto ||
            taskItem.userEmail ||
            taskItem.user?.email ||
            taskItem.email ||
            ""
        );
    }

    function getAssignedDate(taskItem){
        const rawDate = (
            taskItem.assignedDate ||
            taskItem.assigneddate ||
            taskItem.assignDate ||
            taskItem.mappingDate ||
            taskItem.mappedDate ||
            taskItem.date ||
            taskItem.assigned_on ||
            taskItem.assignedOn ||
            taskItem.assigned_at ||
            taskItem.assignedAt
        );

        if(!rawDate)
            return "N/A";

        const parsedDate = new Date(rawDate);
        if(Number.isNaN(parsedDate.getTime()))
            return rawDate;

        return parsedDate.toLocaleDateString();
    }

    function getAssignedBy(taskItem){
        return taskItem.assignedBy || taskItem.addedBy || taskItem.createdBy || fullname || "N/A";
    }

    function getStatus(taskItem){
        const assignedEmail = getAssignedEmail(taskItem);
        const rawStatus = taskItem.status;

        if(rawStatus === null || rawStatus === undefined || rawStatus === "")
            return assignedEmail ? "Pending" : "Not Assigned";

        const normalizedStatus = rawStatus.toString().trim().toLowerCase();

        if(["completed", "complete", "done", "closed"].includes(normalizedStatus))
            return "Completed";

        // Prefer explicit In Progress label when status indicates progress
        if(
            normalizedStatus === 'inprogress' ||
            normalizedStatus.includes('in progress') ||
            normalizedStatus.includes('inprogress')
        )
            return "In Progress";

        if(["pending", "assigned", "open", "1", "0"].includes(normalizedStatus))
            return assignedEmail ? "Pending" : "Not Assigned";

        if(["not assigned", "unassigned", "none", "null"].includes(normalizedStatus))
            return "Not Assigned";

        return assignedEmail ? "Pending" : "Not Assigned";
    }

    function isRestrictedUserRole(){
        const normalizedRole = extractRoleLabel(currentUserRole).toLowerCase();
        if(isAdminUser() || normalizedRole.includes("manager"))
            return false;

        // Some backend responses send numeric role ids instead of names.
        return !["2", "3"].includes(normalizedRole);
    }

    function isAdminUser(){
        const normalizedRole = extractRoleLabel(currentUserRole).toLowerCase();
        return normalizedRole.includes("admin") || normalizedRole === "3";
    }

    function isVisibleTask(taskItem){
        // Admins and managers can see all tasks
        if(!isRestrictedUserRole())
            return true;

        // Restricted users (regular users) can only see tasks assigned to them
        const assignedEmail = getAssignedEmail(taskItem).toLowerCase().trim();
        const currentEmail = currentUserEmail.toLowerCase().trim();
        
        // Only show if assigned email matches current user's email and is not empty
        const isAssignedToUser = assignedEmail && currentEmail && assignedEmail === currentEmail;
        return isAssignedToUser;
    }

    const mappedTasks = tasks.filter((taskItem) => {
        const visible = isVisibleTask(taskItem);
        return visible;
    });

    // My Task menu always shows only tasks assigned to the current user.
    const tasksToShow = isMyTaskMenuActive ? mappedTasks : (isRestrictedUserRole() ? mappedTasks : tasks);

    async function persistTaskStatus(taskId, nextStatus){
        const payload = { taskId, status: nextStatus };
        const requests = [
            { url: apibaseurl + `/api/tasks/status/${taskId}`, method: "PUT", body: { status: nextStatus } },
            { url: apibaseurl + "/api/tasks/update-status", method: "POST", body: payload },
            { url: apibaseurl + `/api/tasks/update/${taskId}`, method: "PUT", body: payload }
        ];

        for(const request of requests){
            try{
                const res = await fetch(request.url, {
                    method: request.method,
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Token: token } : {})
                    },
                    body: JSON.stringify(request.body)
                });

                if(res.ok)
                    return true;
            }
            catch{
                // Try the next backend route if one is available.
            }
        }

        return false;
    }

    async function handleUpdateTaskStatus(taskItem, nextStatus){
        const taskId = taskItem.id;
        setTasks((prevTasks) =>
            prevTasks.map((item) =>
                String(item.id) === String(taskId)
                    ? { ...item, status: nextStatus }
                    : item
            )
        );

        const success = await persistTaskStatus(taskId, nextStatus);
        if(success){
            await fetchTasksFromDatabase(token);
        }
    }

    async function handleDeleteTask(taskId){
        try{
            const res = await fetch(apibaseurl + `/api/tasks/delete/${taskId}`, {
                method: "DELETE",
                headers: {
                    ...(token ? { Token: token } : {})
                }
            });

            if(!res.ok){
                alert("Unable to delete task");
                return;
            }

            await fetchTasksFromDatabase(token);
        } catch(error) {
            alert(error.message || "Unable to delete task");
        }
    }

    return (
        <div className='home'>
            <div className='home-header'>
                <img src="/logo.png" alt='' />
                <div className='info'>
                    {fullname}
                    <img src="/shutdown.png" alt='' onClick={()=>logout()} />
                </div>
            </div>
            <div className='home-workspace'>
                <div className='home-menus'>
                    <ul>
                        {menuList.map((m, index)=>(
                            <li
                                key={m.id ?? `${m.menu}-${m.icon}-${index}`}
                                className={activeMenu?.id === m.id || activeMenu?.menu === m.menu ? "active" : ""}
                                onClick={() => handleMenuSelect(m)}
                            >
                                <img src={imgurl + m.icon} alt='' />{m.menu}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className='home-content'>
                    {isRoleMenuActive ? (
                        <div className='role-panel'>
                            <h3>Role Access Management</h3>

                            <div className='role-block'>
                                <label>Roles</label>
                                <div className='row-inline'>
                                    <input
                                        type='text'
                                        value={roleInput}
                                        onChange={(e)=>setRoleInput(e.target.value)}
                                        placeholder='Enter role name'
                                    />
                                    <button onClick={handleAddRole}>Add Role</button>
                                </div>
                                <div className='role-list'>
                                    {availableRoles.length === 0 ? (
                                        <p>No roles found in database.</p>
                                    ) : (
                                        availableRoles.map((role)=>(
                                            <button
                                                type='button'
                                                key={role}
                                                className='role-chip'
                                                onClick={()=>setRoleInput(role)}
                                            >
                                                {role}
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className='role-block'>
                                <label>Menu</label>
                                <div className='row-inline'>
                                    <input
                                        type='text'
                                        value={menuInput}
                                        onChange={(e)=>setMenuInput(e.target.value)}
                                        placeholder='Enter menu name'
                                    />
                                    <input
                                        type='text'
                                        value={menuLogoInput}
                                        onChange={(e)=>setMenuLogoInput(e.target.value)}
                                        placeholder='Enter logo name (for example: dashboard.png)'
                                    />
                                    <button onClick={handleAddMenu}>Add Menu</button>
                                </div>
                            </div>

                            <div className='role-block'>
                                <label>Map Menu with Roles</label>
                                <div className='mapping-grid'>
                                    <select value={selectedRole} onChange={(e)=>setSelectedRole(e.target.value)}>
                                        <option value=''>Select Role</option>
                                        {availableRoles.map((role)=>(
                                            <option key={role} value={role}>{role}</option>
                                        ))}
                                    </select>

                                    <div className='menu-checklist'>
                                        {availableMenus.map((menuName, index)=>(
                                            <label key={`${menuName}-${index}`}>
                                                <input
                                                    type='checkbox'
                                                    checked={selectedMenus.includes(menuName)}
                                                    onChange={()=>toggleMappedMenu(menuName)}
                                                />
                                                <span>{menuName}</span>
                                            </label>
                                        ))}
                                    </div>

                                    <button className='map-btn' onClick={handleMapRoleMenus}>Add</button>
                                </div>
                            </div>
                        </div>
                    ) : isTaskMenuActive ? (
                        <div className='task-panel'>
                            <h3>{isMyTaskMenuActive ? 'My Assigned Tasks' : 'Task Management'}</h3>

                            {!isMyTaskMenuActive && (
                                <>
                                    <div className='role-block'>
                                        <label>Add New Task</label>
                                        <div className='row-inline'>
                                            <input
                                                type='text'
                                                value={taskInput}
                                                onChange={(e)=>setTaskInput(e.target.value)}
                                                placeholder='Enter task name'
                                            />
                                            <input
                                                type='text'
                                                value={taskDescInput}
                                                onChange={(e)=>setTaskDescInput(e.target.value)}
                                                placeholder='Enter task description'
                                            />
                                            <button onClick={handleAddTask}>Add Task</button>
                                        </div>
                                    </div>

                                    <div className='role-block'>
                                        <label>Map Task With User</label>
                                        <div className='row-inline'>
                                            <select value={mapTaskIdInput} onChange={(e)=>setMapTaskIdInput(e.target.value)}>
                                                <option value="">Select Task</option>
                                                {tasks.map((t) => (
                                                    <option key={t.id} value={t.id}>{t.task}</option>
                                                ))}
                                            </select>

                                            <select value={mapUserEmailInput} onChange={(e)=>setMapUserEmailInput(e.target.value)}>
                                                <option value="">Select User</option>
                                                {users.map((u, i) => (
                                                    <option key={u.id || i} value={u.email}>{u.fullname} ({u.email})</option>
                                                ))}
                                            </select>

                                            <input
                                                type='date'
                                                value={mapAssignedDateInput}
                                                onChange={(e)=>setMapAssignedDateInput(e.target.value)}
                                            />

                                            <input
                                                type='number'
                                                min='0'
                                                value={mapHoursInput}
                                                onChange={(e)=>setMapHoursInput(e.target.value)}
                                                placeholder='Hours'
                                            />

                                            <input
                                                type='number'
                                                min='0'
                                                max='59'
                                                className='minutes-input'
                                                value={mapMinutesInput}
                                                onChange={(e)=>setMapMinutesInput(e.target.value)}
                                                placeholder='Minutes'
                                            />

                                            <button onClick={handleMapTaskToUser}>Map</button>
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className='role-block'>
                                <label>All Tasks From Database</label>
                                {tasksToShow.length === 0 ? (
                                    <p>No tasks found.</p>
                                ) : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                                        <thead>
                                            <tr style={{ backgroundColor: '#f0f0f0', textAlign: 'left' }}>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>S.No</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Task</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Task Description</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Email</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Assigned By</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Date</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Status</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>
                                                    {isMyTaskMenuActive ? 'Actions' : 'Delete'}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {tasksToShow.map((t, index) => (
                                                <tr key={t.id}>
                                                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{index + 1}</td>
                                                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{getTaskName(t)}</td>
                                                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{getTaskDescription(t)}</td>
                                                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>
                                                        {getAssignedEmail(t) || 'Unassigned'}
                                                    </td>
                                                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{getAssignedBy(t)}</td>
                                                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{getAssignedDate(t)}</td>
                                                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>
                                                        <span className={`task-status-badge status-${getStatus(t).toLowerCase().replace(/\s+/g, '-')}`}>
                                                            {getStatus(t)}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>
                                                        {isMyTaskMenuActive ? (
                                                            // Show action buttons only to the assignee and only when not Completed
                                                            (function(){
                                                                try{
                                                                    const assigned = (getAssignedEmail(t) || "").toString().toLowerCase().trim();
                                                                    const current = (currentUserEmail || "").toString().toLowerCase().trim();
                                                                    if(!assigned || !current || assigned !== current)
                                                                        return null;
                                                                    return getStatus(t) !== 'Completed' ? (
                                                                        <>
                                                                            <button
                                                                                type='button'
                                                                                onClick={() => handleUpdateTaskStatus(t, 'Completed')}
                                                                                style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', marginRight: '6px' }}
                                                                            >
                                                                                Completed
                                                                            </button>
                                                                            <button
                                                                                type='button'
                                                                                onClick={() => handleUpdateTaskStatus(t, 'In Progress')}
                                                                                style={{ backgroundColor: '#ffc107', color: 'black', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
                                                                            >
                                                                                In Progress
                                                                            </button>
                                                                        </>
                                                                    ) : null;
                                                                } catch(e) {
                                                                    return null;
                                                                }
                                                            })()
                                                        ) : (
                                                            <button
                                                                type='button'
                                                                onClick={() => handleDeleteTask(t.id)}
                                                                style={{ backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
                                                            >
                                                                Delete
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    ) : isUserMenuActive ? (
                        <div className='user-panel'>
                            <h3>User Management</h3>
                            <div className='role-block'>
                                <label>User List</label>
                                {users.length === 0 ? (
                                    <p>No users found.</p>
                                ) : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                                        <thead>
                                            <tr style={{ backgroundColor: '#f0f0f0', textAlign: 'left' }}>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>ID</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Username</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Email</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Role</th>
                                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {users.map((u, i) => {
                                                const matchedRole = rolesDetails.find(r => r.role === u.role);
                                                const displayRole = matchedRole ? matchedRole.rolename : (u.role || u.rolename || u.roleName);
                                                const displayStatus = u.status === 1 ? 'Active' : 'Deactivated';
                                                
                                                return (
                                                    <tr key={u.id || i}>
                                                        <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{u.id}</td>
                                                        <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{u.fullname}</td>
                                                        <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{u.email}</td>
                                                        <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{displayRole}</td>
                                                        <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{displayStatus}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className='default-panel'>
                            <h3>{activeMenuName || "Content"}</h3>
                            <p>Select a menu from the left to view its content.</p>
                        </div>
                    )}
                </div>
            </div>
            <div className='home-footer'>Copyright @2500090288-P.Narendra 2026. All rights reserved.</div>

            <ProgressBar isProgress={isProgress}/>
        </div>
    );
}

export default Home;