package mth.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import mth.models.Roles;

@Repository
public interface RolesRepository extends JpaRepository<Roles, Long> {

    @Query("select R from Roles R order by R.role")
    List<Roles> findAllRoles();

    @Query("select R.role from Roles R where lower(R.rolename)=lower(:rolename)")
    Object findRoleIdByName(@Param("rolename") String rolename);

    @Query("select coalesce(max(R.role), 0) from Roles R")
    Long findMaxRoleId();
}
