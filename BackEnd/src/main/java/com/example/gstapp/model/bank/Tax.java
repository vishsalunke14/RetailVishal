package com.example.gstapp.model.bank;
import com.example.gstapp.model.authentication.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "taxes")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Tax {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private Double rate;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

}
