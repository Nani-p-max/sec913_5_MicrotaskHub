package mth.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.transaction.Transactional;
import mth.models.Rolesmapping;
import mth.models.RolesmappingId;

@Repository
public interface RolesmappingRepository extends JpaRepository<Rolesmapping, RolesmappingId> {

    @Transactional
    @Modifying
    @Query("delete from Rolesmapping R where R.role=:role")
    void deleteByRole(@Param("role") Long role);

    @Query("select R.mid from Rolesmapping R where R.role=:role")
    List<Long> findMappedMenuIdsByRole(@Param("role") Long role);
}
