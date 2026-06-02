package mth.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import mth.models.Menus;

@Repository
public interface MenusRepository extends JpaRepository<Menus, Long> {

    @Query("select M from Menus M order by M.mid")
    List<Menus> findAllMenus();

    @Query("select M.mid from Menus M where lower(M.menu)=lower(:menu)")
    Object findMidByMenuName(@Param("menu") String menu);

    @Query("select coalesce(max(M.mid), 0) from Menus M")
    Long findMaxMid();
}
