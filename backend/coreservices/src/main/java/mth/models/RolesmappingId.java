package mth.models;

import java.io.Serializable;
import java.util.Objects;

public class RolesmappingId implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long role;
    private Long mid;

    public RolesmappingId() {
    }

    public RolesmappingId(Long role, Long mid) {
        this.role = role;
        this.mid = mid;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof RolesmappingId other)) {
            return false;
        }
        return Objects.equals(role, other.role) && Objects.equals(mid, other.mid);
    }

    @Override
    public int hashCode() {
        return Objects.hash(role, mid);
    }
}
