package ci.propreci.api.controleurs;

import ci.propreci.api.depots.MairieDepot;
import ci.propreci.api.dto.Dtos.MairieDto;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Lecture seule : les mairies sont ajoutées directement dans PostgreSQL par le développeur. */
@RestController
@RequestMapping("/api/mairies")
public class MairieControleur {
    private final MairieDepot mairies;

    public MairieControleur(MairieDepot mairies) {
        this.mairies = mairies;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<MairieDto> lister() {
        return mairies.findAll(Sort.by("nom")).stream().map(MairieDto::de).toList();
    }
}
